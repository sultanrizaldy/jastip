-- RLS and business rules for admins, catalog, settings, saved views (migrations 0002-0007).
begin;

-- ---------------------------------------------------------------- fixtures (as superuser)
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'owner@example.test'),
  ('00000000-0000-0000-0000-0000000000a2', 'editor@example.test'),
  ('00000000-0000-0000-0000-0000000000a3', 'cashier@example.test'),
  ('00000000-0000-0000-0000-0000000000a4', 'stranger@example.test'),
  ('00000000-0000-0000-0000-0000000000a5', 'inactive@example.test');
insert into public.admins (user_id, display_name, role, is_active) values
  ('00000000-0000-0000-0000-0000000000a1', 'Owner',   'owner',   true),
  ('00000000-0000-0000-0000-0000000000a2', 'Editor',  'editor',  true),
  ('00000000-0000-0000-0000-0000000000a3', 'Cashier', 'cashier', true),
  ('00000000-0000-0000-0000-0000000000a5', 'Gone',    'editor',  false);

insert into public.brands (id, name, slug) values ('10000000-0000-0000-0000-000000000001', 'Nike', 'nike');
insert into public.products (id, slug, brand_id, category_id, name, color, store_price, store_sale_price, fee, selling_price, ecommerce_price, status, published_at, source_url, admin_note, legacy_id)
select 'b0000000-0000-0000-0000-000000000001', 'nike-pegasus-black', '10000000-0000-0000-0000-000000000001', id,
       'Pegasus', 'Black', 1000000, 700000, 50000, 750000, 2200000, 'draft', now() - interval '1 day', 'https://shop.example/p', 'rahasia', 'L1'
from public.categories where slug = 'sneakers';
insert into public.product_images (product_id, storage_path, width, height) values
  ('b0000000-0000-0000-0000-000000000001', 'b0000000/x.webp', 800, 1000);
update public.products set status = 'available' where id = 'b0000000-0000-0000-0000-000000000001';

-- A hidden and a future-dated product must never reach the public.
insert into public.products (id, slug, brand_id, category_id, name, store_price, selling_price, status, published_at)
select 'b0000000-0000-0000-0000-000000000002', 'nike-hidden', '10000000-0000-0000-0000-000000000001', id, 'Hidden', 1, 1, 'hidden', now() - interval '1 day'
from public.categories where slug = 'sneakers';
insert into public.products (id, slug, brand_id, category_id, name, store_price, selling_price, status, published_at)
select 'b0000000-0000-0000-0000-000000000003', 'nike-future', '10000000-0000-0000-0000-000000000001', id, 'Future', 1, 1, 'sold_out', now() + interval '2 days'
from public.categories where slug = 'sneakers';
insert into public.product_variants (product_id, size_label) values
  ('b0000000-0000-0000-0000-000000000001', '40'), ('b0000000-0000-0000-0000-000000000002', '41');

-- ---------------------------------------------------------------- generated columns
select t.ok((select save_pct from public.products where slug = 'nike-pegasus-black') = 66, 'save_pct is computed from ecommerce price (66)');
select t.ok((select discount_pct from public.products where slug = 'nike-pegasus-black') = 30, 'discount_pct is computed from store prices (30)');

-- ---------------------------------------------------------------- anon
select t.as_user('anon');
select t.ok((select count(*) from public.v_products_public) = 1, 'anon sees only the visible product through the view');
select t.ok((select count(*) from public.product_variants) = 1, 'anon sees variants of visible products only');
select t.ok((select count(*) from public.product_images) = 1, 'anon sees images of visible products only');
select t.throws('select source_url from public.products', 'anon cannot select source_url', '42501');
select t.throws('select admin_note from public.products', 'anon cannot select admin_note', '42501');
select t.throws('select * from public.products', 'anon cannot select * from products (column grants)', '42501');
select t.ok((select count(*) from public.brands) = 1, 'anon can read brands');
select t.ok((select count(*) from public.categories) >= 5, 'anon can read categories');
select t.throws($$insert into public.brands (name, slug) values ('X', 'x')$$, 'anon cannot insert brands');
select t.throws($$update public.products set name = 'hack'$$, 'anon cannot update products', '42501');
select t.throws('select * from public.admins', 'anon has no access to admins', '42501');
select t.throws('select * from public.import_runs', 'anon has no access to import_runs', '42501');
select t.throws('select * from public.admin_saved_views', 'anon has no access to saved views', '42501');
select t.ok((select count(*) from public.settings where key like 'private.%') = 0, 'anon sees no private settings');
select t.ok((select count(*) from public.settings where key like 'public.%') >= 5, 'anon reads public settings');
select t.throws($$insert into public.settings (key, value) values ('public.x', '{}')$$, 'anon cannot write settings');
select t.ok((select is_new from public.v_products_public where slug = 'nike-pegasus-black') = true, 'view flags new product');
select t.ok((select 'under_1_5jt' = any (badges_effective) from public.v_products_public where slug = 'nike-pegasus-black'), 'view adds under_1_5jt badge');
select t.ok((select effective_price from public.v_products_public where slug = 'nike-pegasus-black') = 750000, 'effective price = selling price without promo');
reset role;

-- ---------------------------------------------------------------- search (as anon)
update public.products set name = 'Pegasus Trail' where id = 'b0000000-0000-0000-0000-000000000001';
select t.as_user('anon');
select t.ok((select count(*) from public.search_products('peg')) = 1, 'search matches a prefix');
select t.ok((select count(*) from public.search_products('nike black')) = 1, 'search matches brand + color');
select t.ok((select count(*) from public.search_products('pegassus')) = 1, 'search tolerates a typo (trigram)');
select t.ok((select count(*) from public.search_products('hidden')) = 0, 'search never returns hidden products');
select t.ok((select count(*) from public.search_products('''; drop table x; --')) = 0, 'search is safe against odd input');
select t.ok((select count(*) from public.search_products('   ')) = 0, 'blank search returns nothing');
reset role;

-- ---------------------------------------------------------------- cashier (read only)
select t.as_user('authenticated', '00000000-0000-0000-0000-0000000000a3');
select t.ok((select count(*) from public.products) = 3, 'cashier reads all products');
select t.ok((select count(*) from public.product_variants) = 2, 'cashier reads all variants');
select t.throws($$insert into public.brands (name, slug) values ('Y', 'y')$$, 'cashier cannot write brands');
with u as (update public.products set name = 'x' returning 1) select t.ok((select count(*) from u) = 0, 'cashier cannot update products (0 rows)');
select t.ok((select count(*) from public.admins) = 1, 'cashier reads only own admin row');
reset role;

-- ---------------------------------------------------------------- editor
select t.as_user('authenticated', '00000000-0000-0000-0000-0000000000a2');
select t.ok((select count(*) from public.products) = 3, 'editor reads all products incl. source_url');
select t.ok((select source_url from public.products where slug = 'nike-pegasus-black') is not null, 'editor can read source_url');
insert into public.brands (name, slug) values ('Adidas', 'adidas');
select t.ok((select count(*) from public.brands) = 2, 'editor can create brands');
update public.products set fee = 60000 where slug = 'nike-pegasus-black';
select t.ok((select fee from public.products where slug = 'nike-pegasus-black') = 60000, 'editor can update products');
insert into public.settings (key, value) values ('public.test', '{"a":1}');
select t.ok((select count(*) from public.settings where key = 'public.test') = 1, 'editor can write public settings');
select t.throws($$insert into public.settings (key, value) values ('private.payment', '{}')$$, 'editor cannot write private settings');
with u as (update public.admins set role = 'owner' where user_id = '00000000-0000-0000-0000-0000000000a2' returning 1) select t.ok((select count(*) from u) = 0, 'editor cannot promote self (0 rows)');
select t.throws($$insert into public.admins (user_id, display_name, role) values ('00000000-0000-0000-0000-0000000000a4', 'x', 'editor')$$, 'editor cannot add admins');
insert into public.admin_saved_views (scope, name, filters) values ('products', 'Draft', '{"status":"draft"}');
select t.ok((select count(*) from public.admin_saved_views) = 1, 'editor manages own saved views');
reset role;

-- ---------------------------------------------------------------- saved views are private
select t.as_user('authenticated', '00000000-0000-0000-0000-0000000000a1');
select t.ok((select count(*) from public.admin_saved_views) = 0, 'owner cannot see the editor''s saved views');
select t.ok((select count(*) from public.admins) = 4, 'owner reads all admins');
reset role;

-- ---------------------------------------------------------------- non-admin and inactive admin
select t.as_user('authenticated', '00000000-0000-0000-0000-0000000000a4');
select t.ok((select count(*) from public.products) = 1, 'signed-in non-admin only sees public products');
select t.throws($$insert into public.brands (name, slug) values ('Z', 'z')$$, 'non-admin cannot write');
reset role;
select t.as_user('authenticated', '00000000-0000-0000-0000-0000000000a5');
select t.ok((select count(*) from public.products) = 1, 'inactive admin loses admin access');
select t.throws($$insert into public.brands (name, slug) values ('Q', 'q')$$, 'inactive admin cannot write');
reset role;

-- ---------------------------------------------------------------- business rules (superuser)
select t.throws($$insert into public.products (slug, brand_id, category_id, name, store_price, store_sale_price, selling_price)
  select 'bad-sale', '10000000-0000-0000-0000-000000000001', id, 'Bad', 100, 200, 100 from public.categories limit 1$$,
  'sale price cannot exceed store price', '23514');
select t.throws($$update public.products set promo_price = 1000 where slug = 'nike-pegasus-black'$$,
  'promo price requires a window', '23514');
select t.throws($$update public.products set promo_price = 800000, promo_starts_at = now(), promo_ends_at = now() + interval '1 day' where slug = 'nike-pegasus-black'$$,
  'promo price must be below selling price', '23514');
select t.throws($$update public.products set badges = array['bogus'] where slug = 'nike-pegasus-black'$$,
  'badges must come from the fixed list', '23514');
select t.throws($$insert into public.products (slug, brand_id, category_id, name, store_price, selling_price, status)
  select 'no-photo', '10000000-0000-0000-0000-000000000001', id, 'NoPhoto', 1, 1, 'available' from public.categories limit 1$$,
  'available product needs a photo', '23514');
select t.throws($$delete from public.product_images where product_id = 'b0000000-0000-0000-0000-000000000001'$$,
  'cannot delete the last photo of an available product', '23514');
select t.throws($$insert into public.product_images (product_id, storage_path, width, height, ring_x) values ('b0000000-0000-0000-0000-000000000001', 'a', 1, 1, 10)$$,
  'ring needs all four values or none', '23514');
insert into public.product_images (product_id, storage_path, width, height, ring_x, ring_y, ring_w, ring_h) values ('b0000000-0000-0000-0000-000000000001', 'b', 1, 1, 100, 100, 200, 200);
select t.ok(true, 'ring with all four values is accepted');
select t.throws($$update public.products set slug = 'Bad Slug' where slug = 'nike-hidden'$$, 'slug format enforced', '23514');

-- Slug change after publishing leaves a redirect; restoring the old slug removes it.
update public.products set slug = 'nike-pegasus-trail-black' where id = 'b0000000-0000-0000-0000-000000000001';
select t.ok((select product_id from public.slug_redirects where old_slug = 'nike-pegasus-black') = 'b0000000-0000-0000-0000-000000000001', 'slug change records a redirect');
update public.products set slug = 'nike-pegasus-black' where id = 'b0000000-0000-0000-0000-000000000001';
select t.ok((select count(*) from public.slug_redirects where old_slug = 'nike-pegasus-black') = 0, 'reusing an old slug clears its redirect');

-- updated_at: real edits bump it, search refreshes (tag rename) do not.
alter table public.products disable trigger products_guard;
update public.products set updated_at = '2020-01-01' where id = 'b0000000-0000-0000-0000-000000000001';
alter table public.products enable trigger products_guard;
create temp table t_before as select updated_at from public.products where id = 'b0000000-0000-0000-0000-000000000001';
insert into public.tags (id, name, slug) values ('20000000-0000-0000-0000-000000000001', 'Chunky', 'chunky');
insert into public.product_tags values ('b0000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001');
select t.ok((select updated_at from public.products where id = 'b0000000-0000-0000-0000-000000000001') = (select updated_at from t_before), 'tag change does not bump products.updated_at');
select t.ok((select search @@ to_tsquery('simple', 'chunky') from public.products where id = 'b0000000-0000-0000-0000-000000000001'), 'search vector includes tags');
update public.tags set name = 'Retro' where id = '20000000-0000-0000-0000-000000000001';
select t.ok((select search @@ to_tsquery('simple', 'retro') from public.products where id = 'b0000000-0000-0000-0000-000000000001'), 'renaming a tag refreshes product search');
update public.brands set name = 'Nikey' where id = '10000000-0000-0000-0000-000000000001';
select t.ok((select search @@ to_tsquery('simple', 'nikey') from public.products where id = 'b0000000-0000-0000-0000-000000000001'), 'renaming a brand refreshes product search');
update public.products set fee = 1 where id = 'b0000000-0000-0000-0000-000000000001';
select t.ok((select updated_at from public.products where id = 'b0000000-0000-0000-0000-000000000001') > (select updated_at from t_before), 'a real edit bumps updated_at');

-- Last active owner is protected.
select t.throws($$update public.admins set is_active = false where user_id = '00000000-0000-0000-0000-0000000000a1'$$, 'last owner cannot be deactivated', '23514');
select t.throws($$delete from public.admins where user_id = '00000000-0000-0000-0000-0000000000a1'$$, 'last owner cannot be deleted', '23514');

-- Public view never leaks internal columns.
select t.ok(not exists (
  select 1 from information_schema.columns
  where table_schema = 'public' and table_name = 'v_products_public'
    and column_name in ('source_url', 'admin_note', 'created_by', 'updated_by', 'legacy_id', 'search')
), 'v_products_public hides internal columns');

-- Every public table has RLS enabled.
select t.ok(not exists (
  select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
), 'every table in public has RLS enabled');

rollback;
