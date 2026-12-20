-- 0006: public view and product search (DATA_MODEL 6, 7).

-- Public projection of products. security_invoker: RLS of the caller applies,
-- so anon only sees visible rows. source_url / admin_note never appear here.
create view public.v_products_public with (security_invoker = true) as
select
  p.id,
  p.slug,
  p.name,
  p.color,
  p.description,
  b.id   as brand_id,
  b.name as brand_name,
  b.slug as brand_slug,
  c.id   as category_id,
  c.name as category_name,
  c.slug as category_slug,
  p.store_price,
  p.store_sale_price,
  p.fee,
  p.selling_price,
  p.ecommerce_price,
  p.ecommerce_url,
  p.ecommerce_checked_at,
  p.save_pct,
  p.discount_pct,
  k.promo_active,
  case when k.promo_active then p.promo_price end   as promo_price,
  case when k.promo_active then p.promo_ends_at end as promo_ends_at,
  case when k.promo_active then p.promo_price else p.selling_price end as effective_price,
  p.status,
  p.published_at,
  (p.status in ('available', 'sold_out') and p.published_at is not null and p.published_at <= now()) as is_visible,
  k.is_new,
  (
    select coalesce(array_agg(distinct x order by x), '{}'::text[])
    from unnest(
      p.badges
      || case when k.is_new then array['new']::text[] else '{}'::text[] end
      || case when (case when k.promo_active then p.promo_price else p.selling_price end) < 1500000
              then array['under_1_5jt']::text[] else '{}'::text[] end
    ) as x
  ) as badges_effective,
  p.is_featured,
  p.sort_weight,
  cover.storage_path  as cover_path,
  cover.blur_data_url as cover_blur,
  cover.alt           as cover_alt,
  coalesce(img.n, 0)  as image_count,
  p.created_at,
  p.updated_at
from public.products p
join public.brands b on b.id = p.brand_id
join public.categories c on c.id = p.category_id
cross join lateral (
  select
    (p.promo_price is not null and p.promo_starts_at <= now() and now() < p.promo_ends_at) as promo_active,
    (p.published_at is not null and p.published_at > now() - interval '14 days') as is_new
) k
left join lateral (
  select i.storage_path, i.blur_data_url, i.alt
  from public.product_images i
  where i.product_id = p.id
  order by i.sort_order, i.created_at
  limit 1
) cover on true
left join lateral (
  select count(*)::int as n from public.product_images i where i.product_id = p.id
) img on true;

grant select on public.v_products_public to anon, authenticated;

-- Search: full-text with prefix matching first, trigram typo tolerance as fallback.
-- Runs with the caller's rights, so anon only finds visible products.
create function public.search_products(q text, lim integer default 24, off integer default 0)
returns setof public.v_products_public
language plpgsql stable
set search_path = ''
as $$
declare
  cleaned text := btrim(regexp_replace(lower(coalesce(q, '')), '[^a-z0-9]+', ' ', 'g'));
  tsq tsquery;
begin
  if cleaned = '' then
    return;
  end if;
  tsq := to_tsquery('simple', regexp_replace(cleaned, ' +', ':* & ', 'g') || ':*');

  return query
    with hits as (
      select p.id, ts_rank(p.search, tsq)::real as rank
        from public.products p
       where p.search @@ tsq
      union all
      select p.id, (extensions.similarity(p.name, cleaned) * 0.5)::real
        from public.products p
       where p.name operator(extensions.%) cleaned
    ),
    best as (select h.id, max(h.rank) as rank from hits h group by h.id)
    select v.*
      from best
      join public.v_products_public v on v.id = best.id
     where v.is_visible
     order by best.rank desc, v.save_pct desc nulls last, v.published_at desc
     limit least(greatest(lim, 1), 100)
    offset greatest(off, 0);
end;
$$;

grant execute on function public.search_products(text, integer, integer) to anon, authenticated;
