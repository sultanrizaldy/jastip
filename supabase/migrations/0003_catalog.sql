-- 0003: catalog tables (DATA_MODEL 5.2): brands, categories, tags, products,
-- product_variants, product_images, product_tags, slug_redirects.

create type public.product_status as enum ('draft', 'available', 'sold_out', 'hidden', 'archived');
create type public.stock_state    as enum ('in_stock', 'limited', 'out');
create type public.tag_kind       as enum ('badge', 'style', 'campaign');

-- ---------------------------------------------------------------- brands
create table public.brands (
  id              uuid primary key default gen_random_uuid(),
  name            text not null unique check (char_length(name) between 1 and 80),
  slug            text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  logo_path       text,
  tenant_note     text check (char_length(tenant_note) <= 200),
  is_featured     boolean not null default false,
  sort_order      integer not null default 0,
  description     text check (char_length(description) <= 1000),
  seo_title       text check (char_length(seo_title) <= 70),
  seo_description text check (char_length(seo_description) <= 160),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- ------------------------------------------------------------ categories
create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 60),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  parent_id   uuid references public.categories (id) on delete set null,
  sort_order  integer not null default 0,
  cover_path  text,
  description text check (char_length(description) <= 1000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (parent_id is distinct from id)
);

-- ------------------------------------------------------------------ tags
create table public.tags (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 40),
  slug       text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  kind       public.tag_kind not null default 'style',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -------------------------------------------------------------- products
create table public.products (
  id                   uuid primary key default gen_random_uuid(),
  slug                 text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  legacy_id            text unique,
  brand_id             uuid not null references public.brands (id) on delete restrict,
  category_id          uuid not null references public.categories (id) on delete restrict,
  name                 text not null check (char_length(name) between 1 and 120),
  color                text check (char_length(color) <= 60),
  description          text check (char_length(description) <= 2000),
  store_price          integer not null check (store_price >= 0),
  store_sale_price     integer check (store_sale_price >= 0),
  fee                  integer not null default 0 check (fee >= 0),
  selling_price        integer not null check (selling_price >= 0),
  ecommerce_price      integer check (ecommerce_price >= 0),
  ecommerce_url        text check (char_length(ecommerce_url) <= 500),
  ecommerce_checked_at timestamptz,
  promo_price          integer check (promo_price >= 0),
  promo_starts_at      timestamptz,
  promo_ends_at        timestamptz,
  status               public.product_status not null default 'draft',
  published_at         timestamptz,
  badges               text[] not null default '{}',
  is_featured          boolean not null default false,
  sort_weight          integer not null default 0,
  source_url           text check (char_length(source_url) <= 500),
  admin_note           text check (char_length(admin_note) <= 2000),
  save_pct             smallint generated always as (
    case when ecommerce_price is not null and ecommerce_price > 0 and ecommerce_price > selling_price
      then round((1 - selling_price::numeric / ecommerce_price) * 100)::smallint
    end
  ) stored,
  discount_pct         smallint generated always as (
    case when store_sale_price is not null and store_price > 0 and store_sale_price < store_price
      then round((1 - store_sale_price::numeric / store_price) * 100)::smallint
    end
  ) stored,
  search               tsvector not null default ''::tsvector,
  created_by           uuid references auth.users (id) on delete set null,
  updated_by           uuid references auth.users (id) on delete set null,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),

  constraint products_sale_le_store check (store_sale_price is null or store_sale_price <= store_price),
  constraint products_promo_window check (
    promo_price is null
    or (promo_starts_at is not null and promo_ends_at is not null and promo_ends_at > promo_starts_at)
  ),
  constraint products_promo_lt_selling check (promo_price is null or promo_price < selling_price),
  constraint products_badges_allowed check (
    badges <@ array['new', 'restock', 'pre_order', 'last_call', 'under_1_5jt']::text[]
  )
);

create index products_status_published_idx on public.products (status, published_at desc);
create index products_brand_status_idx     on public.products (brand_id, status);
create index products_category_status_idx  on public.products (category_id, status);
create index products_featured_idx         on public.products (is_featured) where is_featured;
create index products_save_pct_idx         on public.products (save_pct desc nulls last) where status = 'available';
create index products_search_idx           on public.products using gin (search);
create index products_name_trgm_idx        on public.products using gin (name extensions.gin_trgm_ops);

-- ------------------------------------------------------ product_variants
create table public.product_variants (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products (id) on delete cascade,
  size_label  text not null check (char_length(size_label) between 1 and 20),
  state       public.stock_state not null default 'in_stock',
  stock       integer check (stock >= 0),
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (product_id, size_label)
);

-- --------------------------------------------------------- product_images
create table public.product_images (
  id             uuid primary key default gen_random_uuid(),
  product_id     uuid not null references public.products (id) on delete cascade,
  storage_path   text not null,
  width          integer not null check (width > 0),
  height         integer not null check (height > 0),
  blur_data_url  text check (char_length(blur_data_url) <= 1024),
  alt            text check (char_length(alt) <= 200),
  sort_order     integer not null default 0,
  ring_x         smallint check (ring_x between 0 and 1000),
  ring_y         smallint check (ring_y between 0 and 1000),
  ring_w         smallint check (ring_w between 1 and 1000),
  ring_h         smallint check (ring_h between 1 and 1000),
  hand_note      text check (char_length(hand_note) <= 40),
  created_at     timestamptz not null default now(),
  -- ring marker: all four values or none
  constraint product_images_ring_all_or_none check (
    (ring_x is null and ring_y is null and ring_w is null and ring_h is null)
    or (ring_x is not null and ring_y is not null and ring_w is not null and ring_h is not null)
  )
);
create index product_images_product_idx on public.product_images (product_id, sort_order);

-- ----------------------------------------------------------- product_tags
create table public.product_tags (
  product_id uuid not null references public.products (id) on delete cascade,
  tag_id     uuid not null references public.tags (id) on delete cascade,
  primary key (product_id, tag_id)
);
create index product_tags_tag_idx on public.product_tags (tag_id);

-- --------------------------------------------------------- slug_redirects
create table public.slug_redirects (
  old_slug   text primary key check (old_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index slug_redirects_product_idx on public.slug_redirects (product_id);

-- ================================================================ triggers

create trigger brands_set_updated_at     before update on public.brands     for each row execute function public.set_updated_at();
create trigger categories_set_updated_at before update on public.categories for each row execute function public.set_updated_at();
create trigger tags_set_updated_at       before update on public.tags       for each row execute function public.set_updated_at();
create trigger variants_set_updated_at   before update on public.product_variants for each row execute function public.set_updated_at();

-- Weighted search vector: name/brand A, category/color B, tags C.
-- Generated columns cannot read other tables, so this is trigger-maintained.
create function public.compute_product_search(
  p_id uuid, p_name text, p_color text, p_brand uuid, p_category uuid
) returns tsvector
language sql stable
set search_path = ''
as $$
  select
    setweight(to_tsvector('simple', coalesce(p_name, '')), 'A')
    || setweight(to_tsvector('simple', coalesce((select b.name from public.brands b where b.id = p_brand), '')), 'A')
    || setweight(to_tsvector('simple', coalesce((select c.name from public.categories c where c.id = p_category), '')), 'B')
    || setweight(to_tsvector('simple', coalesce(p_color, '')), 'B')
    || setweight(to_tsvector('simple', coalesce((
         select string_agg(t.name, ' ')
         from public.product_tags pt join public.tags t on t.id = pt.tag_id
         where pt.product_id = p_id
       ), '')), 'C');
$$;

-- Business rules for products (DATA_MODEL 5.2 and 8).
create function public.products_guard() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.search := public.compute_product_search(new.id, new.name, new.color, new.brand_id, new.category_id);

  if tg_op = 'UPDATE' then
    -- Optimistic locking relies on updated_at: only bump it for real edits,
    -- not for search-vector refreshes triggered by tag/brand renames.
    -- Generated columns are not yet computed inside BEFORE triggers, so they are excluded too.
    if (to_jsonb(new) - 'search' - 'updated_at' - 'save_pct' - 'discount_pct')
         is not distinct from (to_jsonb(old) - 'search' - 'updated_at' - 'save_pct' - 'discount_pct') then
      new.updated_at := old.updated_at;
    else
      new.updated_at := now();
    end if;

    -- A published product whose slug changes keeps its old URL alive.
    if new.slug <> old.slug and old.published_at is not null then
      insert into public.slug_redirects (old_slug, product_id)
      values (old.slug, new.id)
      on conflict (old_slug) do update set product_id = excluded.product_id;
    end if;
  end if;

  -- The new slug can no longer be a redirect source.
  delete from public.slug_redirects where old_slug = new.slug;

  -- Available products need at least one photo.
  if new.status = 'available' and (tg_op = 'INSERT' or old.status <> 'available') then
    if not exists (select 1 from public.product_images where product_id = new.id) then
      raise exception 'Produk harus punya minimal satu foto sebelum tersedia'
        using errcode = 'check_violation';
    end if;
  end if;

  return new;
end;
$$;

create trigger products_guard
  before insert or update on public.products
  for each row execute function public.products_guard();

-- Removing the last photo of an available product is not allowed.
create function public.product_images_keep_one() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (select 1 from public.products where id = old.product_id and status = 'available')
     and not exists (
       select 1 from public.product_images where product_id = old.product_id and id <> old.id
     ) then
    raise exception 'Produk tersedia harus punya minimal satu foto'
      using errcode = 'check_violation';
  end if;
  return old;
end;
$$;

create trigger product_images_keep_one
  before delete on public.product_images
  for each row execute function public.product_images_keep_one();

-- Refresh the search vector of products when related names change.
create function public.refresh_product_search(p_ids uuid[]) returns void
language sql
set search_path = ''
as $$
  update public.products p
     set search = public.compute_product_search(p.id, p.name, p.color, p.brand_id, p.category_id)
   where p.id = any (p_ids);
$$;

create function public.product_tags_refresh() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform public.refresh_product_search(array[coalesce(new.product_id, old.product_id)]);
  return null;
end;
$$;
create trigger product_tags_refresh
  after insert or delete on public.product_tags
  for each row execute function public.product_tags_refresh();

create function public.brands_refresh_products() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform public.refresh_product_search(array(select id from public.products where brand_id = new.id));
  return null;
end;
$$;
create trigger brands_refresh_products
  after update of name on public.brands
  for each row when (old.name is distinct from new.name)
  execute function public.brands_refresh_products();

create function public.categories_refresh_products() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform public.refresh_product_search(array(select id from public.products where category_id = new.id));
  return null;
end;
$$;
create trigger categories_refresh_products
  after update of name on public.categories
  for each row when (old.name is distinct from new.name)
  execute function public.categories_refresh_products();

create function public.tags_refresh_products() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform public.refresh_product_search(array(select product_id from public.product_tags where tag_id = new.id));
  return null;
end;
$$;
create trigger tags_refresh_products
  after update of name on public.tags
  for each row when (old.name is distinct from new.name)
  execute function public.tags_refresh_products();
