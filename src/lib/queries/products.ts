import { z } from "zod";
import { PAGE_SIZE, type CatalogFilters } from "../schemas/filters";
import { createPublicClient } from "../supabase/public";
import { fixtureCatalog, fixtureDetail, fixtureList, fixturesEnabled } from "../fixtures";
import { TAGS, cached } from "./cache";
import { withPricePromotions } from "./promotions";

// ---- Row schema: v_products_public (migration 0006). Validated at the boundary.
const rowSchema = z.object({
  id: z.uuid(),
  slug: z.string(),
  name: z.string(),
  color: z.string().nullable(),
  description: z.string().nullable(),
  brand_id: z.uuid(),
  brand_name: z.string(),
  brand_slug: z.string(),
  category_id: z.uuid(),
  category_name: z.string(),
  category_slug: z.string(),
  store_price: z.number().int(),
  store_sale_price: z.number().int().nullable(),
  fee: z.number().int(),
  selling_price: z.number().int(),
  ecommerce_price: z.number().int().nullable(),
  ecommerce_url: z.string().nullable(),
  ecommerce_checked_at: z.string().nullable(),
  save_pct: z.number().int().nullable(),
  discount_pct: z.number().int().nullable(),
  promo_active: z.boolean(),
  promo_price: z.number().int().nullable(),
  promo_ends_at: z.string().nullable(),
  effective_price: z.number().int(),
  status: z.enum(["draft", "available", "sold_out", "hidden", "archived"]),
  published_at: z.string().nullable(),
  is_new: z.boolean(),
  badges_effective: z.array(z.string()),
  is_featured: z.boolean(),
  cover_path: z.string().nullable(),
  cover_blur: z.string().nullable(),
  cover_alt: z.string().nullable(),
  image_count: z.number().int(),
  updated_at: z.string(),
});
type Row = z.infer<typeof rowSchema>;

export interface ProductCardData {
  id: string;
  slug: string;
  name: string;
  color: string | null;
  brand: { id: string; name: string; slug: string };
  category: { id: string; name: string; slug: string };
  price: {
    selling: number;
    effective: number;
    promoActive: boolean;
    promoEndsAt: string | null;
    store: number;
    storeSale: number | null;
    fee: number;
    discountPct: number | null;
    ecommerce: number | null;
    savePct: number | null;
  };
  status: "available" | "sold_out" | "draft" | "hidden" | "archived";
  isNew: boolean;
  isFeatured: boolean;
  badges: string[];
  cover: { path: string; blur: string | null; alt: string | null } | null;
  imageCount: number;
  publishedAt: string | null;
}

export function toCard(r: Row): ProductCardData {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    color: r.color,
    brand: { id: r.brand_id, name: r.brand_name, slug: r.brand_slug },
    category: { id: r.category_id, name: r.category_name, slug: r.category_slug },
    price: {
      selling: r.selling_price,
      effective: r.effective_price,
      promoActive: r.promo_active,
      promoEndsAt: r.promo_ends_at,
      store: r.store_price,
      storeSale: r.store_sale_price,
      fee: r.fee,
      discountPct: r.discount_pct,
      ecommerce: r.ecommerce_price,
      savePct: r.save_pct,
    },
    status: r.status,
    isNew: r.is_new,
    isFeatured: r.is_featured,
    badges: r.badges_effective,
    cover: r.cover_path ? { path: r.cover_path, blur: r.cover_blur, alt: r.cover_alt } : null,
    imageCount: r.image_count,
    publishedAt: r.published_at,
  };
}

export interface ProductPage {
  items: ProductCardData[];
  total: number;
  page: number;
  pageCount: number;
}

const SORTS = {
  new: [
    { col: "sort_weight", asc: false },
    { col: "published_at", asc: false },
  ],
  price_asc: [{ col: "effective_price", asc: true }],
  price_desc: [{ col: "effective_price", asc: false }],
  save: [
    { col: "save_pct", asc: false, nullsFirst: false },
    { col: "published_at", asc: false },
  ],
} as const;

async function listProductsUncached(filters: CatalogFilters): Promise<ProductPage> {
  const db = createPublicClient();

  // Size filter: ids of products that have a matching size which is not sold out.
  let sizeIds: string[] | null = null;
  if (filters.size?.length) {
    const { data, error } = await db
      .from("product_variants")
      .select("product_id")
      .in("size_label", filters.size)
      .neq("state", "out");
    if (error) throw error;
    sizeIds = [...new Set((data ?? []).map((v) => v.product_id as string))];
    if (sizeIds.length === 0) return { items: [], total: 0, page: filters.page, pageCount: 0 };
  }

  interface Filterable<T> {
    in(column: string, values: readonly string[]): T;
    gte(column: string, value: number): T;
    lte(column: string, value: number): T;
  }
  const apply = <T extends Filterable<T>>(q: T): T => {
    let out = q;
    if (filters.brand?.length) out = out.in("brand_slug", filters.brand);
    if (filters.category?.length) out = out.in("category_slug", filters.category);
    if (sizeIds) out = out.in("id", sizeIds);
    if (filters.min !== undefined) out = out.gte("effective_price", filters.min);
    if (filters.max !== undefined) out = out.lte("effective_price", filters.max);
    return out;
  };

  const from = (filters.page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let rows: Row[];
  let total: number;

  if (filters.q) {
    // Search returns ranked rows; filters and paging are applied on the (<=100) hits.
    const { data, error } = await apply(
      db.rpc("search_products", { q: filters.q, lim: 100, off: 0 }),
    );
    if (error) throw error;
    const all = z.array(rowSchema).parse(data ?? []);
    total = all.length;
    rows = all.slice(from, to + 1);
  } else {
    let q = apply(
      db.from("v_products_public").select("*", { count: "exact" }).eq("is_visible", true),
    );
    for (const s of SORTS[filters.sort]) {
      q = q.order(s.col, {
        ascending: s.asc,
        nullsFirst: "nullsFirst" in s ? s.nullsFirst : undefined,
      });
    }
    const { data, error, count } = await q.range(from, to);
    if (error) throw error;
    rows = z.array(rowSchema).parse(data ?? []);
    total = count ?? rows.length;
  }

  return {
    items: rows.map(toCard),
    total,
    page: filters.page,
    pageCount: Math.ceil(total / PAGE_SIZE),
  };
}

export async function listProducts(filters: CatalogFilters): Promise<ProductPage> {
  const page = fixturesEnabled()
    ? fixtureList(filters)
    : await cached(listProductsUncached, ["list-products", JSON.stringify(filters)], {
        tags: [TAGS.products],
        revalidate: 60,
      })(filters);
  return { ...page, items: await withPricePromotions(page.items) };
}

// ---- Product detail
export interface ProductDetail extends ProductCardData {
  description: string | null;
  ecommerceUrl: string | null;
  ecommerceCheckedAt: string | null;
  images: {
    id: string;
    path: string;
    width: number;
    height: number;
    blur: string | null;
    alt: string | null;
    ring: { x: number; y: number; w: number; h: number } | null;
    handNote: string | null;
  }[];
  variants: { id: string; size: string; state: "in_stock" | "limited" | "out" }[];
  tags: { name: string; slug: string }[];
  updatedAt: string;
}

const imageSchema = z.object({
  id: z.uuid(),
  storage_path: z.string(),
  width: z.number().int(),
  height: z.number().int(),
  blur_data_url: z.string().nullable(),
  alt: z.string().nullable(),
  ring_x: z.number().nullable(),
  ring_y: z.number().nullable(),
  ring_w: z.number().nullable(),
  ring_h: z.number().nullable(),
  hand_note: z.string().nullable(),
});
const variantSchema = z.object({
  id: z.uuid(),
  size_label: z.string(),
  state: z.enum(["in_stock", "limited", "out"]),
});

async function getProductBySlugUncached(slug: string): Promise<ProductDetail | null> {
  const db = createPublicClient();
  const { data, error } = await db
    .from("v_products_public")
    .select("*")
    .eq("slug", slug)
    .eq("is_visible", true)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = rowSchema.parse(data);

  const [images, variants, tags] = await Promise.all([
    db
      .from("product_images")
      .select("*")
      .eq("product_id", row.id)
      .order("sort_order")
      .order("created_at"),
    db
      .from("product_variants")
      .select("*")
      .eq("product_id", row.id)
      .order("sort_order")
      .order("size_label"),
    db.from("product_tags").select("tags(name, slug)").eq("product_id", row.id),
  ]);
  for (const r of [images, variants, tags]) if (r.error) throw r.error;

  return {
    ...toCard(row),
    description: row.description,
    ecommerceUrl: row.ecommerce_url,
    ecommerceCheckedAt: row.ecommerce_checked_at,
    updatedAt: row.updated_at,
    images: z
      .array(imageSchema)
      .parse(images.data ?? [])
      .map((i) => ({
        id: i.id,
        path: i.storage_path,
        width: i.width,
        height: i.height,
        blur: i.blur_data_url,
        alt: i.alt,
        ring:
          i.ring_x === null || i.ring_y === null || i.ring_w === null || i.ring_h === null
            ? null
            : // Basis data menyimpan per mil (0–1000); komponen Ring memakai persen.
              { x: i.ring_x / 10, y: i.ring_y / 10, w: i.ring_w / 10, h: i.ring_h / 10 },
        handNote: i.hand_note,
      })),
    variants: z
      .array(variantSchema)
      .parse(variants.data ?? [])
      .map((v) => ({ id: v.id, size: v.size_label, state: v.state })),
    tags: z
      .array(z.object({ tags: z.object({ name: z.string(), slug: z.string() }) }))
      .parse(tags.data ?? [])
      .map((t) => t.tags),
  };
}

export async function getProductBySlug(slug: string): Promise<ProductDetail | null> {
  const product = fixturesEnabled()
    ? fixtureDetail(slug)
    : await cached(getProductBySlugUncached, ["product", slug], {
        tags: [TAGS.products],
        revalidate: 300,
      })(slug);
  return product ? withPricePromotions(product) : null;
}

/** Produk serupa: kategori atau merek yang sama, selain produk ini. */
async function getRelatedUncached(
  productId: string,
  brandId: string,
  categoryId: string,
  limit: number,
): Promise<ProductCardData[]> {
  const db = createPublicClient();
  const { data, error } = await db
    .from("v_products_public")
    .select("*")
    .eq("is_visible", true)
    .eq("status", "available")
    .neq("id", productId)
    .or(`brand_id.eq.${brandId},category_id.eq.${categoryId}`)
    .order("sort_weight", { ascending: false })
    .order("published_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return z
    .array(rowSchema)
    .parse(data ?? [])
    .map(toCard);
}

export async function getRelatedProducts(
  p: { id: string; brand: { id: string }; category: { id: string } },
  limit = 8,
) {
  const items = fixturesEnabled()
    ? fixtureCatalog
        .filter((x) => x.id !== p.id && x.status === "available")
        .filter((x) => x.brand.id === p.brand.id || x.category.id === p.category.id)
        .slice(0, limit)
    : await cached(getRelatedUncached, ["related", p.id, String(limit)], {
        tags: [TAGS.products],
        revalidate: 300,
      })(p.id, p.brand.id, p.category.id, limit);
  return withPricePromotions(items);
}

/** Rak di beranda: unggulan atau terbaru. */
async function getShelfUncached(
  kind: "featured" | "new" | "save",
  limit: number,
): Promise<ProductCardData[]> {
  const db = createPublicClient();
  let q = db.from("v_products_public").select("*").eq("is_visible", true).eq("status", "available");
  if (kind === "featured") q = q.eq("is_featured", true).order("sort_weight", { ascending: false });
  if (kind === "save") q = q.not("save_pct", "is", null).order("save_pct", { ascending: false });
  q = q.order("published_at", { ascending: false }).limit(limit);
  const { data, error } = await q;
  if (error) throw error;
  return z
    .array(rowSchema)
    .parse(data ?? [])
    .map(toCard);
}

export async function getShelf(kind: "featured" | "new" | "save", limit = 8) {
  return withPricePromotions(await getShelfRaw(kind, limit));
}

function getShelfRaw(kind: "featured" | "new" | "save", limit: number) {
  if (fixturesEnabled()) {
    const list = fixtureCatalog.filter((x) => x.status === "available");
    const picked =
      kind === "featured"
        ? list.filter((x) => x.isFeatured)
        : kind === "new"
          ? list.filter((x) => x.isNew)
          : list
              .filter((x) => x.price.savePct !== null)
              .sort((a, b) => b.price.savePct! - a.price.savePct!);
    return Promise.resolve(picked.slice(0, limit));
  }
  return cached(getShelfUncached, ["shelf", kind, String(limit)], {
    tags: [TAGS.products],
    revalidate: 60,
  })(kind, limit);
}

/** Dipakai sitemap dan redirect slug. */
export async function getSlugRedirect(oldSlug: string): Promise<string | null> {
  if (fixturesEnabled()) return null;
  const db = createPublicClient();
  const { data, error } = await db
    .from("slug_redirects")
    .select("product_id")
    .eq("old_slug", oldSlug)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const res = await db
    .from("v_products_public")
    .select("slug")
    .eq("id", data.product_id)
    .eq("is_visible", true)
    .maybeSingle();
  return res.data?.slug ?? null;
}

/** Harga terkini untuk Titipan. Sengaja tanpa cache: harga dihitung ulang dari database setiap kali. */
export async function getProductsByIds(ids: string[]): Promise<ProductCardData[]> {
  if (ids.length === 0) return [];
  return withPricePromotions(await getProductsByIdsRaw(ids));
}

async function getProductsByIdsRaw(ids: string[]): Promise<ProductCardData[]> {
  if (fixturesEnabled()) return fixtureCatalog.filter((p) => ids.includes(p.id));
  const { data, error } = await createPublicClient()
    .from("v_products_public")
    .select("*")
    .eq("is_visible", true)
    .in("id", ids);
  if (error) throw error;
  return z
    .array(rowSchema)
    .parse(data ?? [])
    .map(toCard);
}
