-- RLS, constraints and triggers for F3 tables (migrations 0201-0204).
begin;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000c1', 'owner3@example.test'),
  ('00000000-0000-0000-0000-0000000000c2', 'editor3@example.test'),
  ('00000000-0000-0000-0000-0000000000c3', 'cashier3@example.test');
insert into public.admins (user_id, display_name, role, is_active) values
  ('00000000-0000-0000-0000-0000000000c1', 'Owner',   'owner',   true),
  ('00000000-0000-0000-0000-0000000000c2', 'Editor',  'editor',  true),
  ('00000000-0000-0000-0000-0000000000c3', 'Cashier', 'cashier', true);

insert into public.customers (id, name, whatsapp, consent_at, consent_version) values
  ('cc000000-0000-0000-0000-000000000001', 'Rani', '6281234567890', now(), 'v1');
insert into public.orders (id, number, public_token, customer_id, subtotal_estimated, idempotency_key) values
  ('0d000000-0000-0000-0000-000000000001', 'JP-261220-001', 'abcdefghijklmnopqrstuv',
   'cc000000-0000-0000-0000-000000000001', 2170000, 'idem-key-0001');
insert into public.order_items (order_id, brand_name, product_name, qty, unit_price) values
  ('0d000000-0000-0000-0000-000000000001', 'Adidas', 'Campus 00s', 2, 610000);

-- ------------------------------------------------------------ anon
select t.as_user('anon');
select t.throws($$select * from public.orders$$, 'anon cannot read orders', '42501');
select t.throws($$select * from public.customers$$, 'anon cannot read customers', '42501');
select t.throws($$select * from public.order_items$$, 'anon cannot read order_items', '42501');
select t.throws($$select * from public.payments$$, 'anon cannot read payments', '42501');
select t.throws($$select * from public.promo_codes$$, 'anon cannot read promo_codes', '42501');
select t.throws($$select * from public.restock_requests$$, 'anon cannot read restock_requests', '42501');
select t.throws($$select * from public.audit_log$$, 'anon cannot read audit_log', '42501');
select t.throws($$insert into public.orders (number, public_token, customer_id, subtotal_estimated, idempotency_key)
  values ('JP-261220-002', 'abcdefghijklmnopqrstuw', 'cc000000-0000-0000-0000-000000000001', 1, 'idem-key-0002')$$,
  'anon cannot insert orders', '42501');
reset role;

-- ------------------------------------------------------------ editor: read only
select t.as_user('authenticated', '00000000-0000-0000-0000-0000000000c2');
select t.ok((select count(*) from public.orders) = 1, 'editor reads orders');
select t.ok((select count(*) from public.customers) = 1, 'editor reads customers');
select t.ok((select count(*) from public.audit_log) = 0, 'editor sees no audit rows (owner only)');
update public.orders set admin_note = 'x' where id = '0d000000-0000-0000-0000-000000000001';
select t.ok((select admin_note from public.orders) is null, 'editor cannot update orders (0 rows matched)');
reset role;

-- ------------------------------------------------------------ cashier: status + payments
select t.as_user('authenticated', '00000000-0000-0000-0000-0000000000c3');
update public.orders set status = 'stock_checked' where id = '0d000000-0000-0000-0000-000000000001';
select t.ok((select status from public.orders) = 'stock_checked', 'cashier moves the order status');
delete from public.orders where id = '0d000000-0000-0000-0000-000000000001';
reset role;
select t.ok((select count(*) from public.orders) = 1, 'cashier cannot delete orders');

-- ------------------------------------------------------------ status machine
select t.throws($$update public.orders set status = 'completed' where id = '0d000000-0000-0000-0000-000000000001'$$,
  'cannot jump stock_checked -> completed', '23514');
update public.orders set status = 'awaiting_payment', total_confirmed = 2270000
  where id = '0d000000-0000-0000-0000-000000000001';
select t.ok((select confirmed_at is not null from public.orders), 'confirmed_at is stamped');
select t.ok((select count(*) from public.order_events where kind = 'status') = 2, 'status changes are logged');
select t.throws($$update public.orders set status = 'cancelled' where id = '0d000000-0000-0000-0000-000000000001'$$ || ';' ||
  $$update public.orders set status = 'paid' where id = '0d000000-0000-0000-0000-000000000001'$$,
  'cancelled is terminal', '23514');

-- ------------------------------------------------------------ payment_state is derived
insert into public.payments (id, order_id, amount, state) values
  ('a0000000-0000-0000-0000-000000000001', '0d000000-0000-0000-0000-000000000001', 1000000, 'submitted');
select t.ok((select payment_state from public.orders) = 'unpaid', 'unverified payment does not count');
update public.payments set state = 'verified' where id = 'a0000000-0000-0000-0000-000000000001';
select t.ok((select payment_state from public.orders) = 'partial', 'verified partial payment');
insert into public.payments (order_id, amount, state) values ('0d000000-0000-0000-0000-000000000001', 1270000, 'verified');
select t.ok((select payment_state from public.orders) = 'paid', 'fully paid');
select t.throws($$insert into public.payments (order_id, amount) values ('0d000000-0000-0000-0000-000000000001', 0)$$,
  'payment amount must be positive', '23514');

-- ------------------------------------------------------------ order number
select t.ok(public.next_order_number() ~ '^JP-[0-9]{6}-001$' or public.next_order_number() ~ '^JP-[0-9]{6}-[0-9]{3}$', 'order number format');

-- ------------------------------------------------------------ customer counters + audit
select t.ok((select orders_count from public.customers) = 1, 'customer orders_count');
select t.ok((select total_confirmed from public.customers) = 2270000, 'customer total_confirmed');
select t.ok((select count(*) from public.audit_log where table_name = 'orders') >= 2, 'orders are audited');
select t.ok(not exists (select 1 from public.audit_log where table_name = 'payments' and (after ? 'proof_path')),
  'audit never copies proof_path');

-- ------------------------------------------------------------ constraints
select t.throws($$insert into public.customers (name, whatsapp, consent_at, consent_version)
  values ('x', '0812345', now(), 'v1')$$, 'whatsapp must be E.164 without plus', '23514');
select t.throws($$insert into public.orders (number, public_token, customer_id, subtotal_estimated, idempotency_key, fulfillment)
  values ('JP-261220-009', 'abcdefghijklmnopqrstux', 'cc000000-0000-0000-0000-000000000001', 1, 'idem-key-0009', 'courier')$$,
  'courier orders need an address', '23514');
select t.throws($$insert into public.orders (number, public_token, customer_id, subtotal_estimated, idempotency_key)
  values ('JP-261220-010', 'abcdefghijklmnopqrstuv', 'cc000000-0000-0000-0000-000000000001', 1, 'idem-key-0010')$$,
  'public_token is unique', '23505');
select t.throws($$insert into public.orders (number, public_token, customer_id, subtotal_estimated, idempotency_key)
  values ('JP-261220-011', 'abcdefghijklmnopqrstuy', 'cc000000-0000-0000-0000-000000000001', 1, 'idem-key-0001')$$,
  'idempotency_key is unique', '23505');
select t.throws($$insert into public.promo_codes (code, promotion_id) values ('lower', gen_random_uuid())$$,
  'promo code must be uppercase', '23514');

-- ------------------------------------------------------------ atomic promo claim (0205)
insert into public.promotions (id, name, kind, value, is_active)
  values ('aa000000-0000-0000-0000-000000000001', 'Kode tes', 'price_percent_off', 10, true);
insert into public.promo_codes (id, code, promotion_id, max_uses, is_active) values
  ('bb000000-0000-0000-0000-000000000001', 'HANYASATU', 'aa000000-0000-0000-0000-000000000001', 1, true),
  ('bb000000-0000-0000-0000-000000000002', 'MATI', 'aa000000-0000-0000-0000-000000000001', null, false),
  ('bb000000-0000-0000-0000-000000000003', 'BELUMMULAI', 'aa000000-0000-0000-0000-000000000001', null, true);
update public.promo_codes set starts_at = now() + interval '1 day' where code = 'BELUMMULAI';

select t.ok(public.claim_promo_code('bb000000-0000-0000-0000-000000000001'), 'first claim wins');
select t.ok(not public.claim_promo_code('bb000000-0000-0000-0000-000000000001'), 'second claim is refused at max_uses');
select t.ok((select used_count from public.promo_codes where code = 'HANYASATU') = 1, 'used_count stays at the cap');
select t.ok(not public.claim_promo_code('bb000000-0000-0000-0000-000000000002'), 'inactive code cannot be claimed');
select t.ok(not public.claim_promo_code('bb000000-0000-0000-0000-000000000003'), 'code that has not started cannot be claimed');
select public.release_promo_code('bb000000-0000-0000-0000-000000000001');
select t.ok((select used_count from public.promo_codes where code = 'HANYASATU') = 0, 'release gives the use back');
select public.release_promo_code('bb000000-0000-0000-0000-000000000001');
select t.ok((select used_count from public.promo_codes where code = 'HANYASATU') = 0, 'release never goes below zero');
select t.ok(public.claim_promo_code('bb000000-0000-0000-0000-000000000001'), 'a released code can be claimed again');

select t.as_user('anon');
select t.throws($$select public.claim_promo_code('bb000000-0000-0000-0000-000000000001')$$, 'anon cannot claim', '42501');
reset role;
select t.as_user('authenticated', '00000000-0000-0000-0000-0000000000c1');
select t.throws($$select public.claim_promo_code('bb000000-0000-0000-0000-000000000001')$$, 'even an owner cannot claim from the browser', '42501');
select t.throws($$select public.release_promo_code('bb000000-0000-0000-0000-000000000001')$$, 'owner cannot release from the browser', '42501');
reset role;

-- ------------------------------------------------------------ anonymize customer (0206)
insert into public.customers (id, name, whatsapp, consent_at, consent_version, marketing_opt_in, note) values
  ('cc000000-0000-0000-0000-000000000002', 'Dinda', '6285712342210', now(), 'v1', true, 'suka size 38');
insert into public.orders (id, number, public_token, customer_id, subtotal_estimated, idempotency_key, fulfillment, address, buyer_note, admin_note) values
  ('0d000000-0000-0000-0000-000000000002', 'JP-261220-020', 'abcdefghijklmnopqrstuz',
   'cc000000-0000-0000-0000-000000000002', 500000, 'idem-key-0020', 'courier',
   '{"recipient":"Dinda","street":"Jl. Contoh 1","city":"Tangsel","postalCode":"15310"}', 'titip ya', 'pelanggan rewel');
insert into public.notification_log (order_id, to_whatsapp, template_key, body) values
  ('0d000000-0000-0000-0000-000000000002', '6285712342210', 'order_received', 'Hai Dinda');

select public.anonymize_customer('cc000000-0000-0000-0000-000000000002');
select t.ok((select name from public.customers where id = 'cc000000-0000-0000-0000-000000000002') = 'Pelanggan anonim', 'name is replaced');
select t.ok((select whatsapp from public.customers where id = 'cc000000-0000-0000-0000-000000000002') <> '6285712342210', 'number is replaced');
select t.ok((select whatsapp from public.customers where id = 'cc000000-0000-0000-0000-000000000002') ~ '^62[0-9]{10}$', 'placeholder keeps the number format');
select t.ok((select not marketing_opt_in and note is null and anonymized_at is not null from public.customers where id = 'cc000000-0000-0000-0000-000000000002'), 'consent, note and timestamp updated');
select t.ok((select address->>'street' = '[dihapus]' and buyer_note is null and admin_note is null from public.orders where id = '0d000000-0000-0000-0000-000000000002'), 'order personal data removed');
select t.ok((select subtotal_estimated from public.orders where id = '0d000000-0000-0000-0000-000000000002') = 500000, 'order amounts stay for bookkeeping');
select t.ok((select to_whatsapp <> '6285712342210' and body = '[dihapus]' from public.notification_log where order_id = '0d000000-0000-0000-0000-000000000002'), 'message log is scrubbed');
select t.throws($$select public.anonymize_customer('cc000000-0000-0000-0000-000000000002')$$, 'cannot anonymize twice', 'P0002');
select t.as_user('authenticated', '00000000-0000-0000-0000-0000000000c1');
select t.throws($$select public.anonymize_customer('cc000000-0000-0000-0000-000000000001')$$, 'even an owner cannot call it from the browser', '42501');
reset role;

rollback;
