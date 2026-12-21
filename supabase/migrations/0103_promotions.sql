-- 0103: promotions (DATA_MODEL 5.5, MARKETING 4). F2.

create type public.promo_kind  as enum ('fee_waiver', 'fee_percent_off', 'price_percent_off', 'price_amount_off');
create type public.promo_scope as enum ('all', 'brand', 'category', 'collection', 'product');

create table public.promotions (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (char_length(name) between 1 and 80),
  kind         public.promo_kind not null,
  value        integer not null default 0 check (value >= 0),
  min_subtotal integer check (min_subtotal is null or min_subtotal >= 0),
  scope        public.promo_scope not null default 'all',
  scope_ids    uuid[] not null default '{}',
  priority     integer not null default 100,
  stackable    boolean not null default false,
  show_banner  boolean not null default false,
  is_active    boolean not null default false,
  starts_at    timestamptz,
  ends_at      timestamptz,
  created_by   uuid references auth.users (id) on delete set null,
  updated_by   uuid references auth.users (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint promotions_window check (starts_at is null or ends_at is null or ends_at > starts_at),
  constraint promotions_percent_range check (
    kind not in ('fee_percent_off', 'price_percent_off') or value between 1 and 100),
  constraint promotions_amount_positive check (kind <> 'price_amount_off' or value > 0),
  constraint promotions_scope_ids check (scope = 'all' or cardinality(scope_ids) > 0),
  -- fee promos apply to the whole Titipan, not to one product or brand.
  constraint promotions_fee_scope check (kind not in ('fee_waiver', 'fee_percent_off') or scope = 'all')
);
create index promotions_active_idx on public.promotions (is_active, priority);
create trigger promotions_set_updated_at before update on public.promotions
  for each row execute function public.set_updated_at();

alter table public.promotions enable row level security;
revoke all on public.promotions from anon;
grant select on public.promotions to anon;

create policy promotions_public_read on public.promotions for select to anon, authenticated
  using (is_active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()));
create policy promotions_admin_read  on public.promotions for select to authenticated using (public.is_admin());
create policy promotions_admin_write on public.promotions for all to authenticated
  using (public.admin_role_is('owner', 'editor')) with check (public.admin_role_is('owner', 'editor'));

create function public.active_promotions(at timestamptz default now())
returns setof public.promotions language sql stable security invoker as $$
  select * from public.promotions
  where is_active and (starts_at is null or starts_at <= at) and (ends_at is null or ends_at > at)
  order by priority, created_at
$$;
