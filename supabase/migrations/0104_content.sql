-- 0104: faqs and static_pages (DATA_MODEL 5.5). F2.

create table public.faqs (
  id         uuid primary key default gen_random_uuid(),
  question   text not null check (char_length(question) between 1 and 160),
  answer     text not null check (char_length(answer) between 1 and 2000),
  "group"    text not null default 'general' check ("group" in ('order', 'payment', 'shipping', 'general')),
  sort_order integer not null default 0,
  is_active  boolean not null default true,
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index faqs_group_idx on public.faqs ("group", sort_order);

create table public.static_pages (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title           text not null check (char_length(title) between 1 and 80),
  body_md         text not null default '' check (char_length(body_md) <= 20000),
  is_published    boolean not null default false,
  seo_title       text check (seo_title is null or char_length(seo_title) <= 70),
  seo_description text check (seo_description is null or char_length(seo_description) <= 160),
  created_by      uuid references auth.users (id) on delete set null,
  updated_by      uuid references auth.users (id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create trigger faqs_set_updated_at before update on public.faqs
  for each row execute function public.set_updated_at();
create trigger static_pages_set_updated_at before update on public.static_pages
  for each row execute function public.set_updated_at();

alter table public.faqs         enable row level security;
alter table public.static_pages enable row level security;
revoke all on public.faqs, public.static_pages from anon;
grant select on public.faqs, public.static_pages to anon;

create policy faqs_public_read on public.faqs for select to anon, authenticated using (is_active);
create policy faqs_admin_read  on public.faqs for select to authenticated using (public.is_admin());
create policy faqs_admin_write on public.faqs for all to authenticated
  using (public.admin_role_is('owner', 'editor')) with check (public.admin_role_is('owner', 'editor'));

create policy static_pages_public_read on public.static_pages for select to anon, authenticated using (is_published);
create policy static_pages_admin_read  on public.static_pages for select to authenticated using (public.is_admin());
create policy static_pages_admin_write on public.static_pages for all to authenticated
  using (public.admin_role_is('owner', 'editor')) with check (public.admin_role_is('owner', 'editor'));
