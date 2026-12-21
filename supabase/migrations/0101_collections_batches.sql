-- 0101: collections, collection_products, batches (DATA_MODEL 5.4). F2.

create type public.collection_kind as enum ('manual', 'smart');
create type public.batch_status    as enum ('planned', 'open', 'closed', 'done');

create table public.batches (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 60),
  opens_at   timestamptz not null,
  closes_at  timestamptz not null,
  visit_date date,
  status     public.batch_status not null default 'planned',
  note       text check (note is null or char_length(note) <= 280),
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint batches_window check (closes_at > opens_at)
);
-- Only one batch can be open at a time.
create unique index batches_single_open on public.batches ((true)) where status = 'open';
create trigger batches_set_updated_at before update on public.batches
  for each row execute function public.set_updated_at();

create table public.collections (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title           text not null check (char_length(title) between 1 and 60),
  subtitle        text check (subtitle is null or char_length(subtitle) <= 140),
  kind            public.collection_kind not null default 'manual',
  rule            jsonb,
  cover_path      text,
  starts_at       timestamptz,
  ends_at         timestamptz,
  is_active       boolean not null default false,
  sort_order      integer not null default 0,
  seo_title       text check (seo_title is null or char_length(seo_title) <= 70),
  seo_description text check (seo_description is null or char_length(seo_description) <= 160),
  created_by      uuid references auth.users (id) on delete set null,
  updated_by      uuid references auth.users (id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint collections_window check (starts_at is null or ends_at is null or ends_at > starts_at),
  constraint collections_smart_rule check (kind = 'manual' or rule is not null)
);
create index collections_active_idx on public.collections (is_active, sort_order);
create trigger collections_set_updated_at before update on public.collections
  for each row execute function public.set_updated_at();

create table public.collection_products (
  collection_id uuid not null references public.collections (id) on delete cascade,
  product_id    uuid not null references public.products (id) on delete cascade,
  sort_order    integer not null default 0,
  primary key (collection_id, product_id)
);
create index collection_products_product_idx on public.collection_products (product_id);

alter table public.batches             enable row level security;
alter table public.collections         enable row level security;
alter table public.collection_products enable row level security;

-- Public: only collections that are live right now; batches that are open/closed (for countdowns).
create policy batches_public_read on public.batches for select to anon, authenticated
  using (status in ('open', 'closed'));
create policy batches_admin_read  on public.batches for select to authenticated using (public.is_admin());
create policy batches_admin_write on public.batches for all to authenticated
  using (public.admin_role_is('owner', 'editor')) with check (public.admin_role_is('owner', 'editor'));

create policy collections_public_read on public.collections for select to anon, authenticated
  using (is_active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()));
create policy collections_admin_read  on public.collections for select to authenticated using (public.is_admin());
create policy collections_admin_write on public.collections for all to authenticated
  using (public.admin_role_is('owner', 'editor')) with check (public.admin_role_is('owner', 'editor'));

create policy collection_products_public_read on public.collection_products for select to anon, authenticated
  using (exists (
    select 1 from public.collections c
    where c.id = collection_id and c.is_active
      and (c.starts_at is null or c.starts_at <= now()) and (c.ends_at is null or c.ends_at > now())
  ));
create policy collection_products_admin_read  on public.collection_products for select to authenticated using (public.is_admin());
create policy collection_products_admin_write on public.collection_products for all to authenticated
  using (public.admin_role_is('owner', 'editor')) with check (public.admin_role_is('owner', 'editor'));

revoke all on public.batches, public.collections, public.collection_products from anon;
grant select on public.batches, public.collections, public.collection_products to anon;
