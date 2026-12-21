-- 0202: payments, promo_codes, restock_requests, notification_log (DATA_MODEL 5.7, ORDERS 5-8). F3.
-- No payment gateway: payments are recorded by the owner. Proofs live in the private payment-proofs bucket.

create type public.payment_kind   as enum ('payment', 'refund', 'credit');
create type public.payment_method as enum ('bank_transfer', 'qris', 'cash', 'other');
create type public.verify_state   as enum ('submitted', 'verified', 'rejected');

create table public.payments (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.orders (id) on delete cascade,
  kind        public.payment_kind not null default 'payment',
  method      public.payment_method not null default 'bank_transfer',
  amount      integer not null check (amount > 0),
  state       public.verify_state not null default 'submitted',
  proof_path  text,
  paid_at     timestamptz,
  verified_by uuid references auth.users (id) on delete set null,
  verified_at timestamptz,
  reject_reason text check (reject_reason is null or char_length(reject_reason) <= 300),
  note        text check (note is null or char_length(note) <= 500),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index payments_order_idx on public.payments (order_id);
create index payments_state_idx on public.payments (state);
create trigger payments_set_updated_at before update on public.payments
  for each row execute function public.set_updated_at();

create table public.promo_codes (
  id                 uuid primary key default gen_random_uuid(),
  code               text not null unique check (code ~ '^[A-Z0-9_-]{3,24}$'),
  promotion_id       uuid not null references public.promotions (id) on delete cascade,
  max_uses           integer check (max_uses is null or max_uses > 0),
  used_count         integer not null default 0 check (used_count >= 0),
  per_customer_limit integer check (per_customer_limit is null or per_customer_limit > 0),
  starts_at          timestamptz,
  ends_at            timestamptz,
  is_active          boolean not null default true,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint promo_codes_window check (starts_at is null or ends_at is null or ends_at > starts_at)
);
create trigger promo_codes_set_updated_at before update on public.promo_codes
  for each row execute function public.set_updated_at();
alter table public.orders
  add constraint orders_promo_code_fk foreign key (promo_code_id) references public.promo_codes (id) on delete set null;

create table public.restock_requests (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products (id) on delete cascade,
  variant_id  uuid references public.product_variants (id) on delete cascade,
  whatsapp    text not null check (whatsapp ~ '^62[0-9]{8,13}$'),
  created_at  timestamptz not null default now(),
  notified_at timestamptz
);
create unique index restock_requests_unique on public.restock_requests
  (product_id, coalesce(variant_id, '00000000-0000-0000-0000-000000000000'::uuid), whatsapp);

create table public.notification_log (
  id           bigint generated always as identity primary key,
  order_id     uuid references public.orders (id) on delete set null,
  to_whatsapp  text not null,
  template_key text not null,
  body         text not null,
  channel      text not null default 'wa_link' check (channel in ('wa_link', 'api')),
  sent_by      uuid references auth.users (id) on delete set null,
  sent_at      timestamptz not null default now()
);

alter table public.payments         enable row level security;
alter table public.promo_codes      enable row level security;
alter table public.restock_requests enable row level security;
alter table public.notification_log enable row level security;
revoke all on public.payments, public.promo_codes, public.restock_requests, public.notification_log from anon;
grant select, insert, update, delete on public.payments, public.promo_codes to authenticated;
grant select on public.restock_requests, public.notification_log to authenticated;
grant insert on public.notification_log to authenticated;

create policy payments_admin_read  on public.payments for select to authenticated using (public.is_admin());
create policy payments_staff_write on public.payments for all to authenticated
  using (public.admin_role_is('owner', 'cashier')) with check (public.admin_role_is('owner', 'cashier'));

create policy promo_codes_admin_read  on public.promo_codes for select to authenticated using (public.is_admin());
create policy promo_codes_admin_write on public.promo_codes for all to authenticated
  using (public.admin_role_is('owner', 'editor')) with check (public.admin_role_is('owner', 'editor'));

create policy restock_admin_read on public.restock_requests for select to authenticated using (public.is_admin());
create policy notification_log_admin_read   on public.notification_log for select to authenticated using (public.is_admin());
create policy notification_log_staff_insert on public.notification_log for insert to authenticated
  with check (public.admin_role_is('owner', 'cashier'));

-- Private bucket for payment proofs: no policy on purpose, only the server (service role) reads and writes.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('payment-proofs', 'payment-proofs', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
