-- Admin performance (migration 0207): policies evaluate helpers once, indexes exist, aggregations are right.
begin;

-- ------------------------------------------------------------ policies
-- Every helper call in a policy must sit inside a scalar subquery (an InitPlan), otherwise Postgres runs it
-- once per row and cannot use an index for ORDER BY ... LIMIT. pg_policies prints a wrapped call as
-- "( SELECT is_admin() AS is_admin)", so the count of bare calls must equal the count of wrapped ones.
select t.ok(
  not exists (
    select 1
    from pg_policies p, lateral (select coalesce(p.qual, '') || ' ' || coalesce(p.with_check, '') as e) x
    where p.schemaname in ('public', 'storage')
      and (regexp_count(x.e, 'is_admin\(\)') <> regexp_count(x.e, 'SELECT (public\.)?is_admin\(\)')
        or regexp_count(x.e, 'admin_role_is\(') <> regexp_count(x.e, 'SELECT (public\.)?admin_role_is\(')
        or regexp_count(x.e, 'auth\.uid\(\)') <> regexp_count(x.e, 'SELECT auth\.uid\(\)'))
  ),
  'no policy calls is_admin(), admin_role_is() or auth.uid() once per row');

select t.ok((select count(*) from pg_policies where schemaname = 'public') > 60, 'the rewrite kept every policy');

-- ------------------------------------------------------------ indexes
select t.ok(to_regclass('public.orders_submitted_idx') is not null, 'inbox index exists');
select t.ok(to_regclass('public.products_updated_idx') is not null, 'product list index exists');
select t.ok(to_regclass('public.order_items_product_idx') is not null, 'order_items.product_id index exists');
select t.ok(to_regclass('public.events_type_time_idx') is not null, 'events (type, time) index exists');

-- ------------------------------------------------------------ aggregations
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000c1', 'perf-owner@example.test'),
  ('00000000-0000-0000-0000-0000000000c2', 'perf-user@example.test');
insert into public.admins (user_id, display_name, role, is_active) values
  ('00000000-0000-0000-0000-0000000000c1', 'Owner', 'owner', true);

insert into public.events (type, session_hash, path, meta, occurred_at) values
  ('banner_click', 'aaaaaaaa', '/', '{"module":"banner","id":"b1"}', now() - interval '1 day'),
  ('banner_click', 'bbbbbbbb', '/', '{"module":"banner","id":"b1"}', now() - interval '2 days'),
  ('banner_click', 'cccccccc', '/', '{"module":"hero","id":"h1"}',   now() - interval '3 days'),
  ('bio_click',    'dddddddd', '/bio', '{"link_id":"l1"}',           now() - interval '1 day'),
  ('bio_click',    'eeeeeeee', '/bio', '{"link_id":"l1"}',           now() - interval '1 day'),
  ('banner_click', 'ffffffff', '/', '{"module":"banner"}',            now() - interval '1 day'),  -- no id: ignored
  ('banner_click', 'gggggggg', '/', '{"id":"x"}',                     now() - interval '1 day'),  -- no module: ignored
  ('banner_click', 'hhhhhhhh', '/', '{"module":"banner","id":"old"}', now() - interval '60 days'); -- outside window

select t.as_user('authenticated', '00000000-0000-0000-0000-0000000000c1');
select t.ok((select clicks from public.admin_module_clicks(30) where module = 'banner' and id = 'b1') = 2,
  'banner clicks are counted per module and id');
select t.ok((select clicks from public.admin_module_clicks(30) where module = 'bio' and id = 'l1') = 2,
  'bio clicks use link_id and the bio module');
select t.ok((select count(*) from public.admin_module_clicks(30)) = 3,
  'clicks without module or id, and clicks outside the window, are left out');
select t.ok((select count(*) from public.admin_module_clicks(90) where id = 'old') = 1,
  'a wider window includes older clicks');
reset role;

-- A signed-in user who is not an admin sees nothing: events RLS still applies (SECURITY INVOKER).
select t.as_user('authenticated', '00000000-0000-0000-0000-0000000000c2');
select t.ok((select count(*) from public.admin_module_clicks(30)) = 0, 'a non-admin gets no click data');
reset role;
select t.as_user('anon');
select t.throws($$select * from public.admin_module_clicks(30)$$, 'anon cannot call admin_module_clicks', '42501');
reset role;

-- Catalogue health counts products without a photo, not photo rows.
insert into public.brands (id, name, slug) values ('b0000000-0000-0000-0000-000000000c01', 'Perf Brand', 'perf-brand');
insert into public.products (id, slug, brand_id, category_id, name, store_price, selling_price, status) values
  ('c0000000-0000-0000-0000-000000000001', 'perf-a', 'b0000000-0000-0000-0000-000000000c01', (select id from public.categories limit 1), 'A', 1000, 1100, 'draft'),
  ('c0000000-0000-0000-0000-000000000002', 'perf-b', 'b0000000-0000-0000-0000-000000000c01', (select id from public.categories limit 1), 'B', 1000, 1100, 'draft'),
  ('c0000000-0000-0000-0000-000000000003', 'perf-c', 'b0000000-0000-0000-0000-000000000c01', (select id from public.categories limit 1), 'C', 1000, 1100, 'sold_out');
-- Product A has THREE photos, B and C none. The old calculation (all products minus photo rows) clamped to 0.
insert into public.product_images (product_id, storage_path, width, height, sort_order) values
  ('c0000000-0000-0000-0000-000000000001', 'a/1.webp', 10, 10, 0),
  ('c0000000-0000-0000-0000-000000000001', 'a/2.webp', 10, 10, 1),
  ('c0000000-0000-0000-0000-000000000001', 'a/3.webp', 10, 10, 2);
-- A product may only be "available" once it has a photo, so publish it after the photos exist.
update public.products set status = 'available', published_at = now() where id = 'c0000000-0000-0000-0000-000000000001';

select t.as_user('authenticated', '00000000-0000-0000-0000-0000000000c1');
select t.ok((select no_photo from public.admin_catalog_health()) = 2, 'products without a photo are counted per product');
select t.ok((select live from public.admin_catalog_health()) = 1, 'live count');
select t.ok((select draft from public.admin_catalog_health()) = 1, 'draft count');
select t.ok((select sold_out from public.admin_catalog_health()) = 1, 'sold out count');
reset role;

rollback;
