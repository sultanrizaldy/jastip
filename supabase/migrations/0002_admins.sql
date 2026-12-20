-- 0002: admins and role helpers (DATA_MODEL 5.1)

create type public.admin_role as enum ('owner', 'editor', 'cashier');

create table public.admins (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  role         public.admin_role not null default 'editor',
  is_active    boolean not null default true,
  invited_by   uuid references public.admins (user_id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create trigger admins_set_updated_at
  before update on public.admins
  for each row execute function public.set_updated_at();

-- Helpers used by RLS policies. SECURITY DEFINER so they can read admins
-- without a self-referencing policy; search_path is pinned.
create function public.is_admin() returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins where user_id = auth.uid() and is_active
  );
$$;

create function public.admin_role_is(variadic roles public.admin_role[]) returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins
    where user_id = auth.uid() and is_active and role = any (roles)
  );
$$;

-- Guard: the last active owner can never be deactivated, demoted or deleted.
create function public.admins_keep_owner() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (tg_op = 'DELETE' and old.role = 'owner' and old.is_active)
     or (tg_op = 'UPDATE' and old.role = 'owner' and old.is_active
         and (new.role <> 'owner' or not new.is_active)) then
    if not exists (
      select 1 from public.admins
      where role = 'owner' and is_active and user_id <> old.user_id
    ) then
      raise exception 'Tidak bisa menghapus atau menurunkan owner terakhir'
        using errcode = 'check_violation';
    end if;
  end if;
  return case tg_op when 'DELETE' then old else new end;
end;
$$;

create trigger admins_keep_owner
  before update or delete on public.admins
  for each row execute function public.admins_keep_owner();
