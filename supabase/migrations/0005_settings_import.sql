-- 0005: settings, import_runs, admin_saved_views (DATA_MODEL 5.3).
-- admin_saved_views moved here from F2 because the F1 product list has saved filters.

create table public.settings (
  key        text primary key check (key ~ '^(public|private)\.[a-z0-9_]+$'),
  value      jsonb not null,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);
create trigger settings_set_updated_at before update on public.settings
  for each row execute function public.set_updated_at();

create table public.import_runs (
  id          uuid primary key default gen_random_uuid(),
  source      text not null check (source in ('google_sheet', 'csv')),
  dry_run     boolean not null default false,
  started_at  timestamptz not null default now(),
  finished_at timestamptz,
  created_by  uuid references auth.users (id) on delete set null,
  stats       jsonb not null default '{}'::jsonb,
  report      jsonb not null default '{}'::jsonb
);

create table public.admin_saved_views (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  scope      text not null check (scope in ('products', 'orders')),
  name       text not null check (char_length(name) between 1 and 40),
  filters    jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index admin_saved_views_user_idx on public.admin_saved_views (user_id, scope, sort_order);

alter table public.settings          enable row level security;
alter table public.import_runs       enable row level security;
alter table public.admin_saved_views enable row level security;

revoke all on public.import_runs, public.admin_saved_views from anon;

-- settings: public.* readable by everyone; admins read all; owners write all; editors write public.* only.
create policy settings_public_read on public.settings for select to anon, authenticated
  using (key like 'public.%');
create policy settings_admin_read  on public.settings for select to authenticated
  using (public.is_admin());
create policy settings_owner_write on public.settings for all to authenticated
  using (public.admin_role_is('owner')) with check (public.admin_role_is('owner'));
create policy settings_editor_write_public on public.settings for all to authenticated
  using (key like 'public.%' and public.admin_role_is('editor'))
  with check (key like 'public.%' and public.admin_role_is('editor'));

create policy import_runs_admin_read  on public.import_runs for select to authenticated
  using (public.is_admin());
create policy import_runs_admin_write on public.import_runs for all to authenticated
  using (public.admin_role_is('owner', 'editor')) with check (public.admin_role_is('owner', 'editor'));

create policy saved_views_own on public.admin_saved_views for all to authenticated
  using (user_id = auth.uid() and public.is_admin())
  with check (user_id = auth.uid() and public.is_admin());
