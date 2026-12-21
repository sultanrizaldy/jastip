-- 0201: customers, orders, order_items, order_events (DATA_MODEL 5.7, ORDERS). F3.
-- Orders are written and read by the server only (service role). anon has no access;
-- admins read through RLS, and writes follow the role matrix in DATA_MODEL 9.

create type public.order_status as enum (
  'submitted', 'stock_checked', 'partially_confirmed', 'awaiting_payment', 'paid',
  'purchased', 'packed', 'ready', 'delivered', 'completed', 'cancelled', 'rejected');
create type public.payment_state as enum ('unpaid', 'partial', 'paid', 'refunded', 'credit');
create type public.fulfillment   as enum ('pickup', 'courier', 'instant');
create type public.item_state    as enum ('pending', 'confirmed', 'price_changed', 'unavailable', 'purchased', 'cancelled');

create table public.customers (
  id               uuid primary key default gen_random_uuid(),
  name             text not null check (char_length(name) between 1 and 80),
  whatsapp         text not null unique check (whatsapp ~ '^62[0-9]{8,13}$'),
  note             text check (note is null or char_length(note) <= 500),
  consent_at       timestamptz not null,
  consent_version  text not null check (char_length(consent_version) between 1 and 20),
  marketing_opt_in boolean not null default false,
  anonymized_at    timestamptz,
  orders_count     integer not null default 0,
  total_confirmed  integer not null default 0,
  first_order_at   timestamptz,
  last_order_at    timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create trigger customers_set_updated_at before update on public.customers
  for each row execute function public.set_updated_at();

create table public.orders (
  id                 uuid primary key default gen_random_uuid(),
  number             text not null unique check (number ~ '^JP-[0-9]{6}-[0-9]{3,}$'),
  public_token       text not null unique check (char_length(public_token) = 22),
  customer_id        uuid not null references public.customers (id) on delete restrict,
  batch_id           uuid references public.batches (id) on delete set null,
  status             public.order_status not null default 'submitted',
  payment_state      public.payment_state not null default 'unpaid',
  fulfillment        public.fulfillment not null default 'pickup',
  address            jsonb,
  buyer_note         text check (buyer_note is null or char_length(buyer_note) <= 300),
  admin_note         text check (admin_note is null or char_length(admin_note) <= 2000),
  subtotal_estimated integer not null check (subtotal_estimated >= 0),
  fee_total          integer not null default 0 check (fee_total >= 0),
  discount_total     integer not null default 0 check (discount_total >= 0),
  total_confirmed    integer check (total_confirmed is null or total_confirmed >= 0),
  promo_code_id      uuid,
  source             text check (char_length(source) <= 80),
  medium             text check (char_length(medium) <= 80),
  campaign           text check (char_length(campaign) <= 80),
  idempotency_key    text not null unique check (char_length(idempotency_key) between 8 and 64),
  whatsapp_opened_at timestamptz,
  submitted_at       timestamptz not null default now(),
  confirmed_at       timestamptz,
  paid_at            timestamptz,
  completed_at       timestamptz,
  cancelled_at       timestamptz,
  cancel_reason      text check (cancel_reason is null or char_length(cancel_reason) <= 300),
  payment_deadline   timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint orders_address_required check (fulfillment = 'pickup' or address is not null)
);
create index orders_status_idx   on public.orders (status, submitted_at desc);
create index orders_customer_idx on public.orders (customer_id);
create index orders_batch_idx    on public.orders (batch_id, status);
create index orders_payment_idx  on public.orders (payment_state);
create trigger orders_set_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

-- Snapshot of the product at order time, so history stays right when the product changes.
create table public.order_items (
  id                    uuid primary key default gen_random_uuid(),
  order_id              uuid not null references public.orders (id) on delete cascade,
  product_id            uuid references public.products (id) on delete set null,
  brand_name            text not null,
  product_name          text not null,
  color                 text,
  size_label            text,
  image_path            text,
  qty                   integer not null check (qty between 1 and 20),
  unit_price            integer not null check (unit_price >= 0),
  unit_fee              integer not null default 0 check (unit_fee >= 0),
  ecommerce_price       integer check (ecommerce_price >= 0),
  state                 public.item_state not null default 'pending',
  confirmed_unit_price  integer check (confirmed_unit_price >= 0),
  admin_note            text check (admin_note is null or char_length(admin_note) <= 500),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create index order_items_order_idx on public.order_items (order_id);
create trigger order_items_set_updated_at before update on public.order_items
  for each row execute function public.set_updated_at();

-- Append-only history.
create table public.order_events (
  id          bigint generated always as identity primary key,
  order_id    uuid not null references public.orders (id) on delete cascade,
  kind        text not null check (kind in ('status', 'item', 'payment', 'note', 'message')),
  from_status public.order_status,
  to_status   public.order_status,
  actor_type  text not null check (actor_type in ('admin', 'buyer', 'system')),
  actor_id    uuid references auth.users (id) on delete set null,
  note        text check (note is null or char_length(note) <= 500),
  meta        jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index order_events_order_idx on public.order_events (order_id, created_at);

alter table public.customers    enable row level security;
alter table public.orders       enable row level security;
alter table public.order_items  enable row level security;
alter table public.order_events enable row level security;
revoke all on public.customers, public.orders, public.order_items, public.order_events from anon;
revoke all on public.order_events from authenticated;
grant select, insert, update, delete on public.customers, public.orders, public.order_items to authenticated;
grant select, insert on public.order_events to authenticated;

create policy customers_admin_read  on public.customers for select to authenticated using (public.is_admin());
create policy customers_owner_write on public.customers for all to authenticated
  using (public.admin_role_is('owner')) with check (public.admin_role_is('owner'));

create policy orders_admin_read  on public.orders for select to authenticated using (public.is_admin());
create policy orders_staff_write on public.orders for update to authenticated
  using (public.admin_role_is('owner', 'cashier')) with check (public.admin_role_is('owner', 'cashier'));
create policy orders_owner_write on public.orders for all to authenticated
  using (public.admin_role_is('owner')) with check (public.admin_role_is('owner'));

create policy order_items_admin_read  on public.order_items for select to authenticated using (public.is_admin());
create policy order_items_staff_write on public.order_items for update to authenticated
  using (public.admin_role_is('owner', 'cashier')) with check (public.admin_role_is('owner', 'cashier'));
create policy order_items_owner_write on public.order_items for all to authenticated
  using (public.admin_role_is('owner')) with check (public.admin_role_is('owner'));

create policy order_events_admin_read   on public.order_events for select to authenticated using (public.is_admin());
create policy order_events_staff_insert on public.order_events for insert to authenticated
  with check (public.admin_role_is('owner', 'cashier'));
