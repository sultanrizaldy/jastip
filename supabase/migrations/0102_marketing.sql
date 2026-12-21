-- 0102: marketing modules (DATA_MODEL 5.5). F2.
-- Shared shape: is_active, starts_at, ends_at, sort_order, created_by, updated_by.
-- A module shows when is_active and now() is inside [starts_at, ends_at).

create type public.marketing_bg as enum ('blush', 'lav', 'butter', 'ink', 'rasp');

create table public.announcements (
  id           uuid primary key default gen_random_uuid(),
  style        text not null default 'ink' check (style in ('ink', 'rasp', 'butter', 'blush')),
  text         text not null check (char_length(text) between 1 and 90),
  link_label   text check (link_label is null or char_length(link_label) <= 20),
  link_href    text check (link_href is null or link_href ~ '^(/|https://)'),
  countdown_to timestamptz,
  batch_id     uuid references public.batches (id) on delete set null,
  dismissible  boolean not null default true,
  placement    text not null default 'site' check (placement in ('site', 'bio')),
  is_active    boolean not null default false,
  starts_at    timestamptz,
  ends_at      timestamptz,
  sort_order   integer not null default 0,
  created_by   uuid references auth.users (id) on delete set null,
  updated_by   uuid references auth.users (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint announcements_window check (starts_at is null or ends_at is null or ends_at > starts_at),
  constraint announcements_link_pair check ((link_label is null) = (link_href is null)),
  constraint announcements_one_countdown check (countdown_to is null or batch_id is null)
);

create table public.hero_slides (
  id            uuid primary key default gen_random_uuid(),
  template      text not null default 'collage' check (template in ('collage', 'spotlight', 'text')),
  eyebrow       text check (eyebrow is null or char_length(eyebrow) <= 24),
  headline      text not null check (char_length(headline) between 1 and 40),
  accent_word   text check (accent_word is null or char_length(accent_word) <= 40),
  body          text check (body is null or char_length(body) <= 140),
  cta_label     text check (cta_label is null or char_length(cta_label) <= 22),
  cta_href      text check (cta_href is null or cta_href ~ '^(/|https://)'),
  tab_label     text not null default 'Sale' check (char_length(tab_label) between 1 and 12),
  bg            public.marketing_bg not null default 'blush',
  product_id    uuid references public.products (id) on delete set null,
  images        jsonb not null default '[]'::jsonb check (jsonb_typeof(images) = 'array' and jsonb_array_length(images) <= 3),
  hand_note     text check (hand_note is null or char_length(hand_note) <= 40),
  sticker_text  text check (sticker_text is null or char_length(sticker_text) <= 18),
  sticker_big   text check (sticker_big is null or char_length(sticker_big) <= 4),
  is_active     boolean not null default false,
  starts_at     timestamptz,
  ends_at       timestamptz,
  sort_order    integer not null default 0,
  created_by    uuid references auth.users (id) on delete set null,
  updated_by    uuid references auth.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint hero_slides_window check (starts_at is null or ends_at is null or ends_at > starts_at),
  constraint hero_slides_cta_pair check ((cta_label is null) = (cta_href is null)),
  constraint hero_slides_spotlight_product check (template <> 'spotlight' or product_id is not null),
  constraint hero_slides_accent_in_headline check (accent_word is null or position(accent_word in headline) > 0)
);

create table public.promo_banners (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null default 'custom' check (kind in ('countdown', 'free_fee', 'channel', 'custom')),
  title       text not null check (char_length(title) between 1 and 48),
  accent_word text check (accent_word is null or char_length(accent_word) <= 48),
  body        text check (body is null or char_length(body) <= 140),
  cta_label   text check (cta_label is null or char_length(cta_label) <= 22),
  cta_href    text check (cta_href is null or cta_href ~ '^(/|https://)'),
  bg          public.marketing_bg not null default 'rasp',
  image_path  text,
  batch_id    uuid references public.batches (id) on delete set null,
  slot        integer not null default 1 check (slot between 1 and 3),
  is_active   boolean not null default false,
  starts_at   timestamptz,
  ends_at     timestamptz,
  sort_order  integer not null default 0,
  created_by  uuid references auth.users (id) on delete set null,
  updated_by  uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint promo_banners_window check (starts_at is null or ends_at is null or ends_at > starts_at),
  constraint promo_banners_cta_pair check ((cta_label is null) = (cta_href is null))
);

create table public.highlights (
  id         uuid primary key default gen_random_uuid(),
  label      text not null check (char_length(label) between 1 and 14),
  image_path text not null,
  href       text not null check (href ~ '^(/|https://)'),
  badge_text text check (badge_text is null or char_length(badge_text) <= 8),
  version    integer not null default 1 check (version >= 1),
  is_active  boolean not null default false,
  starts_at  timestamptz,
  ends_at    timestamptz,
  sort_order integer not null default 0,
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint highlights_window check (starts_at is null or ends_at is null or ends_at > starts_at)
);

create table public.bio_links (
  id         uuid primary key default gen_random_uuid(),
  title      text not null check (char_length(title) between 1 and 28),
  subtitle   text check (subtitle is null or char_length(subtitle) <= 36),
  image_path text,
  icon       text check (icon is null or icon in ('whatsapp', 'instagram', 'tiktok')),
  href       text not null check (href ~ '^(/|https://)'),
  style      text not null default 'blush' check (style in ('blush', 'rasp', 'ink', 'white')),
  is_active  boolean not null default false,
  starts_at  timestamptz,
  ends_at    timestamptz,
  sort_order integer not null default 0,
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bio_links_window check (starts_at is null or ends_at is null or ends_at > starts_at)
);

create table public.utm_links (
  id               uuid primary key default gen_random_uuid(),
  name             text not null check (char_length(name) between 1 and 60),
  short_code       text not null unique check (short_code ~ '^[a-z0-9]{3,24}$'),
  destination_path text not null check (destination_path ~ '^/'),
  utm_source       text not null check (utm_source ~ '^[a-z0-9_-]{1,40}$'),
  utm_medium       text not null check (utm_medium ~ '^[a-z0-9_-]{1,40}$'),
  utm_campaign     text not null check (utm_campaign ~ '^[a-z0-9-]{1,60}$'),
  utm_content      text check (utm_content is null or utm_content ~ '^[a-z0-9_-]{1,60}$'),
  created_by       uuid references auth.users (id) on delete set null,
  created_at       timestamptz not null default now()
);

do $$
declare tbl text;
begin
  foreach tbl in array array['announcements', 'hero_slides', 'promo_banners', 'highlights', 'bio_links'] loop
    execute format('create index %I on public.%I (is_active, sort_order)', tbl || '_active_idx', tbl);
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()',
                   tbl || '_set_updated_at', tbl);
    execute format('alter table public.%I enable row level security', tbl);
    execute format('revoke all on public.%I from anon', tbl);
    execute format('grant select on public.%I to anon', tbl);
    execute format($p$create policy %I on public.%I for select to anon, authenticated
      using (is_active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()))$p$,
      tbl || '_public_read', tbl);
    execute format('create policy %I on public.%I for select to authenticated using (public.is_admin())',
                   tbl || '_admin_read', tbl);
    execute format($p$create policy %I on public.%I for all to authenticated
      using (public.admin_role_is('owner', 'editor')) with check (public.admin_role_is('owner', 'editor'))$p$,
      tbl || '_admin_write', tbl);
  end loop;
end $$;

-- utm_links is admin-only: the /go/{code} route resolves codes with the service role.
alter table public.utm_links enable row level security;
revoke all on public.utm_links from anon;
create policy utm_links_admin_read  on public.utm_links for select to authenticated using (public.is_admin());
create policy utm_links_admin_write on public.utm_links for all to authenticated
  using (public.admin_role_is('owner', 'editor')) with check (public.admin_role_is('owner', 'editor'));
