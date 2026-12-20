-- 0004: RLS for admins and catalog (DATA_MODEL 9). Every table has RLS and policies.
-- Roles: anon (public), authenticated (only admins ever sign in; sign-ups are disabled).

alter table public.admins           enable row level security;
alter table public.brands           enable row level security;
alter table public.categories       enable row level security;
alter table public.tags             enable row level security;
alter table public.products         enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_images   enable row level security;
alter table public.product_tags     enable row level security;
alter table public.slug_redirects   enable row level security;

-- ----------------------------------------------------------------- admins
revoke all on public.admins from anon;

create policy admins_select_self  on public.admins for select to authenticated
  using (user_id = auth.uid());
create policy admins_owner_all    on public.admins for all to authenticated
  using (public.admin_role_is('owner')) with check (public.admin_role_is('owner'));

-- ---------------------------------------------- brands, categories, tags
-- Public read; editors and owners write; cashiers read only.
create policy brands_public_read     on public.brands     for select to anon, authenticated using (true);
create policy categories_public_read on public.categories for select to anon, authenticated using (true);
create policy tags_public_read       on public.tags       for select to anon, authenticated using (true);

create policy brands_admin_write     on public.brands     for all to authenticated
  using (public.admin_role_is('owner', 'editor')) with check (public.admin_role_is('owner', 'editor'));
create policy categories_admin_write on public.categories for all to authenticated
  using (public.admin_role_is('owner', 'editor')) with check (public.admin_role_is('owner', 'editor'));
create policy tags_admin_write       on public.tags       for all to authenticated
  using (public.admin_role_is('owner', 'editor')) with check (public.admin_role_is('owner', 'editor'));

-- --------------------------------------------------------------- products
-- Anonymous visitors only get public columns of visible rows. source_url,
-- admin_note, legacy_id, created_by and updated_by are never granted to anon.
-- The app reads through v_products_public (security_invoker), not this table.
revoke all on public.products from anon;
grant select (
  id, slug, brand_id, category_id, name, color, description,
  store_price, store_sale_price, fee, selling_price,
  ecommerce_price, ecommerce_url, ecommerce_checked_at,
  promo_price, promo_starts_at, promo_ends_at,
  status, published_at, badges, is_featured, sort_weight,
  save_pct, discount_pct, search, created_at, updated_at
) on public.products to anon;

create policy products_public_read on public.products for select to anon, authenticated
  using (status in ('available', 'sold_out') and published_at is not null and published_at <= now());
create policy products_admin_read  on public.products for select to authenticated
  using (public.is_admin());
create policy products_admin_write on public.products for all to authenticated
  using (public.admin_role_is('owner', 'editor')) with check (public.admin_role_is('owner', 'editor'));

-- ------------------------------------- variants, images, product_tags
create policy variants_public_read on public.product_variants for select to anon, authenticated
  using (exists (
    select 1 from public.products p
    where p.id = product_id
      and p.status in ('available', 'sold_out') and p.published_at is not null and p.published_at <= now()
  ));
create policy images_public_read on public.product_images for select to anon, authenticated
  using (exists (
    select 1 from public.products p
    where p.id = product_id
      and p.status in ('available', 'sold_out') and p.published_at is not null and p.published_at <= now()
  ));
create policy product_tags_public_read on public.product_tags for select to anon, authenticated
  using (exists (
    select 1 from public.products p
    where p.id = product_id
      and p.status in ('available', 'sold_out') and p.published_at is not null and p.published_at <= now()
  ));

create policy variants_admin_read     on public.product_variants for select to authenticated using (public.is_admin());
create policy images_admin_read       on public.product_images   for select to authenticated using (public.is_admin());
create policy product_tags_admin_read on public.product_tags     for select to authenticated using (public.is_admin());

create policy variants_admin_write on public.product_variants for all to authenticated
  using (public.admin_role_is('owner', 'editor')) with check (public.admin_role_is('owner', 'editor'));
create policy images_admin_write on public.product_images for all to authenticated
  using (public.admin_role_is('owner', 'editor')) with check (public.admin_role_is('owner', 'editor'));
create policy product_tags_admin_write on public.product_tags for all to authenticated
  using (public.admin_role_is('owner', 'editor')) with check (public.admin_role_is('owner', 'editor'));

-- --------------------------------------------------------- slug_redirects
create policy slug_redirects_public_read on public.slug_redirects for select to anon, authenticated using (true);
create policy slug_redirects_admin_write on public.slug_redirects for all to authenticated
  using (public.admin_role_is('owner', 'editor')) with check (public.admin_role_is('owner', 'editor'));
