-- 0206: anonymize a customer (ORDERS 9, SECURITY 9). Orders and amounts stay for the books.
-- Name, WhatsApp number, notes and delivery addresses are replaced; payment proofs are dropped by the
-- server action (storage objects are not reachable from SQL). Owner-only, called by the server.

create function public.anonymize_customer(p_customer uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  masked text;
  tries integer := 0;
begin
  if not exists (select 1 from public.customers where id = p_customer and anonymized_at is null) then
    raise exception 'customer not found or already anonymized' using errcode = 'P0002';
  end if;
  loop
    -- 62 + 10 random digits: matches the whatsapp check and stays unique.
    masked := '62' || lpad((floor(random() * 10000000000))::bigint::text, 10, '0');
    exit when not exists (select 1 from public.customers where whatsapp = masked);
    tries := tries + 1;
    if tries > 20 then raise exception 'could not allocate a placeholder number'; end if;
  end loop;

  update public.customers
     set name = 'Pelanggan anonim',
         whatsapp = masked,
         note = null,
         marketing_opt_in = false,
         anonymized_at = now()
   where id = p_customer;

  -- Courier and instant orders must keep an address (orders_address_required), so they get a placeholder.
  update public.orders
     set address = case
           when fulfillment = 'pickup' then null
           else '{"recipient":"[dihapus]","street":"[dihapus]","city":"[dihapus]","postalCode":"00000"}'::jsonb
         end,
         buyer_note = null,
         admin_note = null
   where customer_id = p_customer;

  update public.notification_log
     set to_whatsapp = masked, body = '[dihapus]'
   where order_id in (select id from public.orders where customer_id = p_customer);
end $$;
revoke all on function public.anonymize_customer(uuid) from public, anon, authenticated;
grant execute on function public.anonymize_customer(uuid) to service_role;
