-- 0207: admin performance (no behaviour change).
--
-- 1. RLS helpers were called once per row. `is_admin()`, `admin_role_is(...)` and `auth.uid()` are
--    STABLE functions; inside a policy Postgres evaluates them for every row it examines, and a
--    function call in the filter also stops the planner from using an index for ORDER BY ... LIMIT.
--    Wrapping each call in a scalar subquery turns it into an InitPlan that runs once per statement.
-- 2. Indexes for the admin read paths that had none.
-- 3. Aggregations the dashboard used to do in Node over up to 20,000 rows each.

-- 1. Policies ------------------------------------------------------------------------------------
-- Rewrites every policy that still has a bare helper call. Idempotent: a policy that is already
-- wrapped is skipped (pg_policies prints a wrapped call as "( SELECT is_admin() AS is_admin)").
do $$
declare
  p record;
  using_sql text;
  check_sql text;
  stmt text;

  wrap text[] := array[
    -- [regex, replacement]
    'is_admin\(\)',                                  '(select public.is_admin())',
    'admin_role_is\(VARIADIC ARRAY\[[^\]]*\]\)',     '(select public.\&)',
    'auth\.uid\(\)',                                  '(select auth.uid())'
  ];
  i int;
begin
  for p in
    select schemaname, tablename, policyname, qual, with_check
    from pg_policies
    where schemaname in ('public', 'storage')
      and (coalesce(qual, '') || coalesce(with_check, '')) ~ '(is_admin\(\)|admin_role_is\(|auth\.uid\(\))'
  loop
    using_sql := p.qual;
    check_sql := p.with_check;

    -- Count bare calls: total occurrences minus those already inside a "SELECT ..." wrapper.
    if (coalesce(regexp_count(coalesce(p.qual, '') || coalesce(p.with_check, ''), 'is_admin\(\)'), 0)
        + coalesce(regexp_count(coalesce(p.qual, '') || coalesce(p.with_check, ''), 'admin_role_is\('), 0)
        + coalesce(regexp_count(coalesce(p.qual, '') || coalesce(p.with_check, ''), 'auth\.uid\(\)'), 0))
       = (coalesce(regexp_count(coalesce(p.qual, '') || coalesce(p.with_check, ''), 'SELECT (public\.)?is_admin\(\)'), 0)
        + coalesce(regexp_count(coalesce(p.qual, '') || coalesce(p.with_check, ''), 'SELECT (public\.)?admin_role_is\('), 0)
        + coalesce(regexp_count(coalesce(p.qual, '') || coalesce(p.with_check, ''), 'SELECT auth\.uid\(\)'), 0))
    then
      continue;
    end if;

    i := 1;
    while i < array_length(wrap, 1) loop
      if using_sql is not null then
        using_sql := regexp_replace(using_sql, wrap[i], wrap[i + 1], 'g');
      end if;
      if check_sql is not null then
        check_sql := regexp_replace(check_sql, wrap[i], wrap[i + 1], 'g');
      end if;
      i := i + 2;
    end loop;

    stmt := format('alter policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
    if using_sql is not null then stmt := stmt || format(' using (%s)', using_sql); end if;
    if check_sql is not null then stmt := stmt || format(' with check (%s)', check_sql); end if;
    execute stmt;
  end loop;
end $$;

-- 2. Indexes -------------------------------------------------------------------------------------
-- Inbox: newest orders first.
create index if not exists orders_submitted_idx on public.orders (submitted_at desc);
-- Admin product list sorts by updated_at by default.
create index if not exists products_updated_idx on public.products (updated_at desc);
-- Foreign keys read when a product is opened or deleted.
create index if not exists order_items_product_idx on public.order_items (product_id);
create index if not exists notification_log_order_idx on public.notification_log (order_id, sent_at desc);
-- Dashboard: banner and bio clicks in a time window.
create index if not exists events_type_time_idx on public.events (type, occurred_at desc);

-- 3. Dashboard aggregations ---------------------------------------------------------------------
-- Clicks per marketing module over the last p_days. SECURITY INVOKER: events RLS still decides who sees rows.
create function public.admin_module_clicks(p_days int default 30)
returns table (module text, id text, clicks bigint)
language sql stable security invoker
set search_path = ''
as $$
  select m.module, m.id, count(*)::bigint as clicks
  from (
    select case when e.type = 'bio_click' then 'bio' else e.meta ->> 'module' end as module,
           case when e.type = 'bio_click' then e.meta ->> 'link_id' else e.meta ->> 'id' end as id
    from public.events e
    where e.type in ('banner_click', 'bio_click')
      and e.occurred_at >= now() - make_interval(days => greatest(1, least(p_days, 366)))
  ) m
  where coalesce(m.module, '') <> '' and coalesce(m.id, '') <> ''
  group by m.module, m.id
  order by clicks desc
  limit 12
$$;
revoke all on function public.admin_module_clicks(int) from public, anon;
grant execute on function public.admin_module_clicks(int) to authenticated;

-- Catalogue health in one round trip. "no_photo" counts products, not photo rows.
create function public.admin_catalog_health()
returns table (live bigint, draft bigint, sold_out bigint, no_photo bigint)
language sql stable security invoker
set search_path = ''
as $$
  select count(*) filter (where p.status = 'available'),
         count(*) filter (where p.status = 'draft'),
         count(*) filter (where p.status = 'sold_out'),
         count(*) filter (where not exists (select 1 from public.product_images i where i.product_id = p.id))
  from public.products p
$$;
revoke all on function public.admin_catalog_health() from public, anon;
grant execute on function public.admin_catalog_health() to authenticated;
