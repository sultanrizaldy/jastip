-- 0204: audit_log (DATA_MODEL 5.7). Insert-only; sensitive columns are never copied. F3.

create table public.audit_log (
  id         bigint generated always as identity primary key,
  at         timestamptz not null default now(),
  actor_id   uuid,
  action     text not null check (action in ('insert', 'update', 'delete')),
  table_name text not null,
  row_id     text not null,
  before     jsonb,
  after      jsonb
);
create index audit_log_table_idx on public.audit_log (table_name, row_id, at desc);

alter table public.audit_log enable row level security;
revoke all on public.audit_log from anon, authenticated;
grant select on public.audit_log to authenticated;
create policy audit_log_owner_read on public.audit_log for select to authenticated
  using (public.admin_role_is('owner'));

create function public.audit_row() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  secret text[] := array['proof_path', 'address', 'whatsapp'];
  b jsonb; a jsonb; rid text;
begin
  if tg_op in ('UPDATE', 'DELETE') then b := to_jsonb(old) - secret; end if;
  if tg_op in ('INSERT', 'UPDATE') then a := to_jsonb(new) - secret; end if;
  rid := coalesce(a ->> 'id', b ->> 'id');
  if tg_op = 'UPDATE' and a = b then return null; end if;
  insert into public.audit_log (actor_id, action, table_name, row_id, before, after)
  values (auth.uid(), lower(tg_op), tg_table_name, rid, b, a);
  return null;
end $$;

create trigger orders_audit      after insert or update or delete on public.orders      for each row execute function public.audit_row();
create trigger payments_audit    after insert or update or delete on public.payments    for each row execute function public.audit_row();
create trigger promo_codes_audit after insert or update or delete on public.promo_codes for each row execute function public.audit_row();
create trigger batches_audit     after insert or update or delete on public.batches     for each row execute function public.audit_row();
create trigger promotions_audit  after insert or update or delete on public.promotions  for each row execute function public.audit_row();
