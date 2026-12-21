-- RLS and constraints for F2 tables (migrations 0101-0105).
begin;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000b1', 'owner2@example.test'),
  ('00000000-0000-0000-0000-0000000000b2', 'editor2@example.test'),
  ('00000000-0000-0000-0000-0000000000b3', 'cashier2@example.test');
insert into public.admins (user_id, display_name, role, is_active) values
  ('00000000-0000-0000-0000-0000000000b1', 'Owner',   'owner',   true),
  ('00000000-0000-0000-0000-0000000000b2', 'Editor',  'editor',  true),
  ('00000000-0000-0000-0000-0000000000b3', 'Cashier', 'cashier', true);

insert into public.announcements (id, text, is_active, starts_at, ends_at) values
  ('a1000000-0000-0000-0000-000000000001', 'live now',   true,  now() - interval '1 hour', now() + interval '1 hour'),
  ('a1000000-0000-0000-0000-000000000002', 'scheduled',  true,  now() + interval '1 hour', now() + interval '2 hours'),
  ('a1000000-0000-0000-0000-000000000003', 'expired',    true,  now() - interval '2 hours', now() - interval '1 hour'),
  ('a1000000-0000-0000-0000-000000000004', 'draft',      false, null, null),
  ('a1000000-0000-0000-0000-000000000005', 'open ended', true,  null, null);

-- ------------------------------------------------------------ anon
select t.as_user('anon');
select t.ok((select count(*) from public.announcements) = 2, 'anon sees only live announcements (live now + open ended)');
select t.throws($$insert into public.announcements (text) values ('x')$$, 'anon cannot insert announcements', '42501');
select t.throws($$select * from public.utm_links$$, 'anon cannot read utm_links', '42501');
select t.throws($$select * from public.events$$, 'anon cannot read events', '42501');
select t.throws($$insert into public.events (type, session_hash, path) values ('page_view', 'abcdefgh', '/')$$,
  'anon cannot insert events directly', '42501');
select t.throws($$select * from public.daily_stats$$, 'anon cannot read daily_stats', '42501');
reset role;

-- --------------------------------------------------- batches & collections
insert into public.batches (id, name, opens_at, closes_at, status) values
  ('ba000000-0000-0000-0000-000000000001', 'Batch open',    now() - interval '1 day', now() + interval '2 days', 'open'),
  ('ba000000-0000-0000-0000-000000000002', 'Batch planned', now() + interval '9 days', now() + interval '12 days', 'planned');
select t.throws($$insert into public.batches (name, opens_at, closes_at, status)
  values ('second open', now(), now() + interval '1 day', 'open')$$, 'only one batch can be open', '23505');
select t.throws($$insert into public.batches (name, opens_at, closes_at) values ('bad', now(), now() - interval '1 day')$$,
  'batch must close after it opens', '23514');

insert into public.collections (id, slug, title, is_active) values
  ('c0000000-0000-0000-0000-000000000001', 'new-in', 'New In', true),
  ('c0000000-0000-0000-0000-000000000002', 'secret', 'Secret', false);
insert into public.brands (id, name, slug) values ('10000000-0000-0000-0000-000000000002', 'Adidas', 'adidas');
insert into public.products (id, slug, brand_id, category_id, name, store_price, selling_price, status, published_at)
select 'b0000000-0000-0000-0000-0000000000f1', 'adidas-x', '10000000-0000-0000-0000-000000000002', id, 'X', 1, 1, 'draft', now()
from public.categories where slug = 'sneakers';
insert into public.collection_products (collection_id, product_id) values
  ('c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-0000000000f1'),
  ('c0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-0000000000f1');
select t.throws($$insert into public.collections (slug, title, kind) values ('smart-no-rule', 'S', 'smart')$$,
  'smart collection needs a rule', '23514');

select t.as_user('anon');
select t.ok((select count(*) from public.batches) = 1, 'anon sees only the open batch');
select t.ok((select count(*) from public.collections) = 1, 'anon sees only active collections');
select t.ok((select count(*) from public.collection_products) = 1, 'anon sees members of active collections only');
reset role;

-- ------------------------------------------------------------ roles
select t.as_user('authenticated', '00000000-0000-0000-0000-0000000000b2');
select t.ok((select count(*) from public.announcements) = 5, 'editor reads all announcements incl. drafts');
insert into public.announcements (text) values ('editor wrote this');
select t.ok(true, 'editor can write announcements');
reset role;

select t.as_user('authenticated', '00000000-0000-0000-0000-0000000000b3');
select t.ok((select count(*) from public.announcements) = 6, 'cashier reads all announcements');
select t.throws($$insert into public.announcements (text) values ('nope')$$, 'cashier cannot write announcements', '42501');
select t.ok((select count(*) from public.events) = 0, 'cashier sees no events');
reset role;

-- ------------------------------------------------------ content limits
select t.throws($$insert into public.announcements (text) values (repeat('x', 91))$$, 'announcement text max 90', '23514');
select t.throws($$insert into public.announcements (text, link_href, link_label) values ('x', 'javascript:alert(1)', 'go')$$,
  'link must be internal or https', '23514');
select t.throws($$insert into public.announcements (text, link_label) values ('x', 'go')$$, 'link label needs a destination', '23514');
select t.throws($$insert into public.hero_slides (headline, accent_word) values ('Hello', 'World')$$,
  'accent word must be inside the headline', '23514');
select t.throws($$insert into public.hero_slides (template, headline) values ('spotlight', 'No product')$$,
  'spotlight needs a product', '23514');
select t.throws($$insert into public.hero_slides (headline, images)
  values ('x', '[{},{},{},{}]'::jsonb)$$, 'hero allows at most 3 photos', '23514');
select t.throws($$insert into public.highlights (label, image_path, href) values (repeat('x', 15), 'a', '/x')$$,
  'highlight label max 14', '23514');
select t.throws($$insert into public.utm_links (name, short_code, destination_path, utm_source, utm_medium, utm_campaign)
  values ('n', 'AB', '/katalog', 'instagram', 'story', 'x')$$, 'short code is lowercase alphanumeric, 3+', '23514');

-- ------------------------------------------------------------ promotions
insert into public.promotions (name, kind, value, is_active) values ('Fee off 50', 'fee_percent_off', 50, true);
select t.throws($$insert into public.promotions (name, kind, value) values ('x', 'price_percent_off', 120)$$,
  'percent promo capped at 100', '23514');
select t.throws($$insert into public.promotions (name, kind, value, scope) values ('x', 'price_percent_off', 10, 'brand')$$,
  'scoped promo needs ids', '23514');
select t.throws($$insert into public.promotions (name, kind, value, scope, scope_ids)
  values ('x', 'fee_waiver', 0, 'brand', array['10000000-0000-0000-0000-000000000001']::uuid[])$$,
  'fee promos cannot be scoped to a brand', '23514');
select t.ok((select count(*) from public.active_promotions()) = 1, 'active_promotions returns live promos');
select t.ok((select count(*) from public.active_promotions(now() + interval '400 days')) = 1, 'open-ended promo stays active');

-- ------------------------------------------------------------ content
insert into public.faqs (question, answer, is_active) values ('Q?', 'A.', true), ('Hidden?', 'No.', false);
insert into public.static_pages (slug, title, is_published) values ('about', 'About', true), ('terms', 'Terms', false);
select t.as_user('anon');
select t.ok((select count(*) from public.faqs) = 1, 'anon sees active faqs only');
select t.ok((select count(*) from public.static_pages) = 1, 'anon sees published pages only');
reset role;

-- ------------------------------------------------------------ events
insert into public.events (type, session_hash, path, source, medium, campaign) values
  ('wa_click', 'hash-aaaa-1', '/produk/x', 'instagram', 'story', 'last-call'),
  ('wa_click', 'hash-aaaa-1', '/produk/y', 'instagram', 'story', 'last-call'),
  ('wa_click', 'hash-bbbb-2', '/produk/x', 'instagram', 'story', 'last-call'),
  ('page_view',      'hash-bbbb-2', '/',          null, null, null);
select t.throws($$insert into public.events (type, session_hash, path) values ('page_view', 'short', '/')$$,
  'session hash must look hashed', '23514');
select t.throws($$insert into public.events (type, session_hash, path) values ('page_view', 'abcdefgh', 'no-slash')$$,
  'event path must start with a slash', '23514');
select t.throws($$insert into public.events (type, session_hash, path, source) values ('page_view', 'abcdefgh', '/', 'Has Space')$$,
  'utm source is slug-shaped', '23514');
select public.refresh_daily_stats(current_date);
select t.ok((select count from public.daily_stats where type = 'wa_click' and campaign = 'last-call') = 3, 'daily_stats counts events');
select t.ok((select unique_sessions from public.daily_stats where type = 'wa_click' and campaign = 'last-call') = 2, 'daily_stats counts unique sessions');
select public.refresh_daily_stats(current_date);
select t.ok((select count(*) from public.daily_stats) = 2, 'refresh is idempotent');

select t.as_user('authenticated', '00000000-0000-0000-0000-0000000000b2');
select t.ok((select count(*) from public.events) = 4, 'editor reads events');
delete from public.events;
reset role;
select t.ok((select count(*) from public.events) = 4, 'admins cannot delete events through the API');

select t.as_user('authenticated', '00000000-0000-0000-0000-0000000000b2');
select t.ok((select count(*) from public.daily_stats) = 2, 'editor reads daily_stats');
reset role;

rollback;
