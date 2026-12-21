-- 0205: atomic promo code claim (ORDERS 7). Server only. Returns false when the code ran out or is not live.

create function public.claim_promo_code(p_code uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  n integer;
begin
  update public.promo_codes
     set used_count = used_count + 1
   where id = p_code
     and is_active
     and (max_uses is null or used_count < max_uses)
     and (starts_at is null or starts_at <= now())
     and (ends_at is null or ends_at > now());
  get diagnostics n = row_count;
  return n = 1;
end $$;
revoke all on function public.claim_promo_code(uuid) from public, anon, authenticated;
grant execute on function public.claim_promo_code(uuid) to service_role;

-- Release a claim when the order could not be saved.
create function public.release_promo_code(p_code uuid) returns void
language sql security definer set search_path = '' as $$
  update public.promo_codes set used_count = greatest(0, used_count - 1) where id = p_code
$$;
revoke all on function public.release_promo_code(uuid) from public, anon, authenticated;
grant execute on function public.release_promo_code(uuid) to service_role;
