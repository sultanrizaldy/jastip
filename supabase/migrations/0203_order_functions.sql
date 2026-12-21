-- 0203: order number, status guard, payment_state and customer counters (DATA_MODEL 6, 8; ORDERS 3). F3.

-- JP-YYMMDD-NNN, sequential per day (Asia/Jakarta). The advisory lock serialises concurrent callers.
create function public.next_order_number() returns text
language plpgsql security definer set search_path = '' as $$
declare
  day  text := to_char(now() at time zone 'Asia/Jakarta', 'YYMMDD');
  prefix text;
  seq  integer;
begin
  perform pg_advisory_xact_lock(hashtext('order_number:' || day));
  prefix := 'JP-' || day || '-';
  select coalesce(max(substring(number from '[0-9]+$')::integer), 0) + 1 into seq
  from public.orders where number like prefix || '%';
  return prefix || lpad(seq::text, 3, '0');
end $$;
revoke all on function public.next_order_number() from public, anon, authenticated;
grant execute on function public.next_order_number() to service_role;

-- Legal status transitions (ORDERS 3). Terminal states never move; cancel/reject are allowed from any open state.
create function public.order_status_allowed(a public.order_status, b public.order_status) returns boolean
language sql immutable as $$
  select a = b or case a
    when 'submitted'           then b in ('stock_checked', 'partially_confirmed', 'awaiting_payment', 'cancelled', 'rejected')
    when 'stock_checked'       then b in ('awaiting_payment', 'partially_confirmed', 'cancelled', 'rejected')
    when 'partially_confirmed' then b in ('awaiting_payment', 'stock_checked', 'cancelled', 'rejected')
    when 'awaiting_payment'    then b in ('paid', 'cancelled')
    when 'paid'                then b in ('purchased', 'cancelled')
    when 'purchased'           then b in ('packed', 'ready', 'cancelled')
    when 'packed'              then b in ('ready', 'cancelled')
    when 'ready'               then b in ('delivered', 'completed', 'cancelled')
    when 'delivered'           then b in ('completed')
    else false end
$$;

create function public.orders_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    if not public.order_status_allowed(old.status, new.status) then
      raise exception 'illegal order status change % -> %', old.status, new.status using errcode = '23514';
    end if;
    new.confirmed_at := case when new.status in ('stock_checked', 'partially_confirmed', 'awaiting_payment')
                             then coalesce(new.confirmed_at, now()) else new.confirmed_at end;
    new.paid_at      := case when new.status = 'paid' then coalesce(new.paid_at, now()) else new.paid_at end;
    new.completed_at := case when new.status = 'completed' then coalesce(new.completed_at, now()) else new.completed_at end;
    new.cancelled_at := case when new.status in ('cancelled', 'rejected') then coalesce(new.cancelled_at, now()) else new.cancelled_at end;
    insert into public.order_events (order_id, kind, from_status, to_status, actor_type, actor_id)
    values (new.id, 'status', old.status, new.status,
            case when auth.uid() is null then 'system' else 'admin' end, auth.uid());
  end if;
  return new;
end $$;
create trigger orders_guard before update on public.orders
  for each row execute function public.orders_guard();

-- orders.payment_state is derived from verified payments (ORDERS 5).
create function public.recompute_payment_state(p_order uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  paid_sum   integer;
  refund_sum integer;
  credit_sum integer;
  due        integer;
  st         public.payment_state;
begin
  select coalesce(sum(amount) filter (where kind = 'payment'), 0),
         coalesce(sum(amount) filter (where kind = 'refund'), 0),
         coalesce(sum(amount) filter (where kind = 'credit'), 0)
    into paid_sum, refund_sum, credit_sum
  from public.payments where order_id = p_order and state = 'verified';
  select coalesce(total_confirmed, subtotal_estimated + fee_total - discount_total) into due
  from public.orders where id = p_order;
  st := case
    when refund_sum > 0 and refund_sum >= paid_sum then 'refunded'
    when credit_sum > 0 and paid_sum - refund_sum - credit_sum <= 0 then 'credit'
    when paid_sum - refund_sum <= 0 then 'unpaid'
    when paid_sum - refund_sum < due then 'partial'
    else 'paid' end;
  update public.orders set payment_state = st where id = p_order and payment_state is distinct from st;
end $$;
revoke all on function public.recompute_payment_state(uuid) from public, anon, authenticated;

create function public.payments_after_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.recompute_payment_state(coalesce(new.order_id, old.order_id));
  return null;
end $$;
create trigger payments_after_change after insert or update or delete on public.payments
  for each row execute function public.payments_after_change();

-- Customer counters.
create function public.customers_refresh(p_customer uuid) returns void
language sql security definer set search_path = '' as $$
  update public.customers c set
    orders_count    = s.n,
    total_confirmed = s.total,
    first_order_at  = s.first_at,
    last_order_at   = s.last_at
  from (
    select count(*)::int as n,
           coalesce(sum(total_confirmed) filter (where status not in ('cancelled', 'rejected')), 0)::int as total,
           min(submitted_at) as first_at, max(submitted_at) as last_at
    from public.orders where customer_id = p_customer
  ) s
  where c.id = p_customer
$$;
revoke all on function public.customers_refresh(uuid) from public, anon, authenticated;

create function public.orders_after_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.customers_refresh(new.customer_id);
  return null;
end $$;
create trigger orders_after_change after insert or update of status, total_confirmed on public.orders
  for each row execute function public.orders_after_change();
