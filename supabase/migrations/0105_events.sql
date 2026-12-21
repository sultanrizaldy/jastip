-- 0105: events and daily_stats (DATA_MODEL 5.6, ANALYTICS). F2.
-- Anonymous, aggregate-only. No IP, no phone number, no tracking cookie.

-- Names follow ANALYTICS.md section 3. order_submit arrives with F3 but is declared now so the
-- enum never needs a second migration.
create type public.event_type as enum (
  'page_view', 'product_view', 'wa_click', 'order_submit', 'share', 'bio_click',
  'search', 'banner_click', 'follow_click'
);

create table public.events (
  id            bigint generated always as identity primary key,
  occurred_at   timestamptz not null default now(),
  type          public.event_type not null,
  product_id    uuid references public.products (id) on delete set null,
  session_hash  text not null check (char_length(session_hash) between 8 and 64),
  source        text check (source is null or source ~ '^[a-z0-9_-]{1,40}$'),
  medium        text check (medium is null or medium ~ '^[a-z0-9_-]{1,40}$'),
  campaign      text check (campaign is null or campaign ~ '^[a-z0-9-]{1,60}$'),
  content       text check (content is null or content ~ '^[a-z0-9_-]{1,60}$'),
  path          text not null check (char_length(path) <= 200 and path ~ '^/'),
  referrer_host text check (referrer_host is null or char_length(referrer_host) <= 100),
  device        text not null default 'mobile' check (device in ('mobile', 'desktop', 'tablet')),
  meta          jsonb not null default '{}'::jsonb check (pg_column_size(meta) <= 512)
);
create index events_time_idx    on public.events (occurred_at desc);
create index events_type_idx    on public.events (type, occurred_at);
create index events_product_idx on public.events (product_id, occurred_at);

create table public.daily_stats (
  day             date not null,
  type            public.event_type not null,
  source          text not null default '',
  medium          text not null default '',
  campaign        text not null default '',
  product_id      uuid references public.products (id) on delete cascade,
  count           integer not null check (count >= 0),
  unique_sessions integer not null check (unique_sessions >= 0)
);
create unique index daily_stats_key on public.daily_stats
  (day, type, source, medium, campaign, coalesce(product_id, '00000000-0000-0000-0000-000000000000'::uuid));

alter table public.events      enable row level security;
alter table public.daily_stats enable row level security;
revoke all on public.events, public.daily_stats from anon;

-- Inserts happen through the server (service role, which bypasses RLS). Admins read; nobody edits.
create policy events_admin_read      on public.events      for select to authenticated
  using (public.admin_role_is('owner', 'editor'));
create policy daily_stats_admin_read on public.daily_stats for select to authenticated
  using (public.admin_role_is('owner', 'editor'));

create function public.refresh_daily_stats(day date) returns void
language sql security invoker as $$
  delete from public.daily_stats where daily_stats.day = refresh_daily_stats.day;
  insert into public.daily_stats (day, type, source, medium, campaign, product_id, count, unique_sessions)
  select refresh_daily_stats.day, type, coalesce(source, ''), coalesce(medium, ''), coalesce(campaign, ''),
         product_id, count(*), count(distinct session_hash)
  from public.events
  where occurred_at >= (refresh_daily_stats.day::timestamp at time zone 'Asia/Jakarta')
    and occurred_at <  ((refresh_daily_stats.day + 1)::timestamp at time zone 'Asia/Jakarta')
  group by type, coalesce(source, ''), coalesce(medium, ''), coalesce(campaign, ''), product_id
$$;
revoke all on function public.refresh_daily_stats(date) from public, anon;
