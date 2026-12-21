import { z } from "zod";
import { createPublicClient } from "../supabase/public";
import { fixturesEnabled } from "../fixtures";
import { fixtureCollections, fixtureManualIds } from "../fixtures/collections";
import { getProductsByIds, listProducts, type ProductCardData } from "./products";
import { TAGS, cached } from "./cache";
import { listBrands, listCategories } from "./taxonomy";

/** Batas barang yang dihitung per koleksi. Koleksi kampanye berisi puluhan barang, bukan ribuan. */
const MAX_ITEMS = 300;

const ruleSchema = z
  .object({
    brand_ids: z.array(z.uuid()).max(20).optional(),
    category_ids: z.array(z.uuid()).max(20).optional(),
    price_max: z.number().int().min(0).optional(),
    min_save_pct: z.number().int().min(0).max(100).optional(),
    only_new_days: z.number().int().min(1).max(365).optional(),
  })
  .partial();
export type CollectionRule = z.infer<typeof ruleSchema>;

const collectionRow = z.object({
  id: z.uuid(),
  slug: z.string(),
  title: z.string(),
  subtitle: z.string().nullable(),
  kind: z.enum(["manual", "smart"]),
  rule: z.unknown().nullable(),
  cover_path: z.string().nullable(),
  starts_at: z.string().nullable(),
  ends_at: z.string().nullable(),
  sort_order: z.number().int(),
  seo_title: z.string().nullable(),
  seo_description: z.string().nullable(),
});

export interface Collection {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  kind: "manual" | "smart";
  rule: CollectionRule | null;
  coverPath: string | null;
  startsAt: string | null;
  endsAt: string | null;
  sortOrder: number;
  seoTitle: string | null;
  seoDescription: string | null;
}

function toCollection(r: z.infer<typeof collectionRow>): Collection {
  const parsed = r.rule ? ruleSchema.safeParse(r.rule) : null;
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    subtitle: r.subtitle,
    kind: r.kind,
    rule: parsed?.success ? parsed.data : null,
    coverPath: r.cover_path,
    startsAt: r.starts_at,
    endsAt: r.ends_at,
    sortOrder: r.sort_order,
    seoTitle: r.seo_title,
    seoDescription: r.seo_description,
  };
}

/** RLS hanya mengizinkan koleksi yang sedang tayang, jadi draf dan yang sudah berakhir tidak pernah muncul di sini. */
async function listCollectionsUncached(): Promise<Collection[]> {
  const { data, error } = await createPublicClient()
    .from("collections")
    .select(
      "id,slug,title,subtitle,kind,rule,cover_path,starts_at,ends_at,sort_order,seo_title,seo_description",
    )
    .order("sort_order")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return z
    .array(collectionRow)
    .parse(data ?? [])
    .map(toCollection);
}
const listCollectionsCached = cached(listCollectionsUncached, ["collections"], {
  tags: [TAGS.marketing],
  revalidate: 60,
});
export const listCollections = (): Promise<Collection[]> =>
  fixturesEnabled() ? Promise.resolve(fixtureCollections()) : listCollectionsCached();

export async function getCollection(slug: string): Promise<Collection | null> {
  return (await listCollections()).find((c) => c.slug === slug) ?? null;
}

async function manualIds(collectionId: string): Promise<string[]> {
  if (fixturesEnabled()) return fixtureManualIds();
  const { data, error } = await createPublicClient()
    .from("collection_products")
    .select("product_id,sort_order")
    .eq("collection_id", collectionId)
    .order("sort_order")
    .limit(MAX_ITEMS);
  if (error) throw error;
  return (data ?? []).map((r) => r.product_id as string);
}

/** Aturan koleksi pintar: dasar disaring di database, sisanya (hemat, baru) di memori atas paling banyak 300 barang. */
async function smartItems(rule: CollectionRule): Promise<ProductCardData[]> {
  const [brands, categories] = await Promise.all([listBrands(), listCategories()]);
  const brand = rule.brand_ids?.length
    ? brands.filter((b) => rule.brand_ids!.includes(b.id)).map((b) => b.slug)
    : undefined;
  const category = rule.category_ids?.length
    ? categories.filter((c) => rule.category_ids!.includes(c.id)).map((c) => c.slug)
    : undefined;
  if (
    (rule.brand_ids?.length && !brand?.length) ||
    (rule.category_ids?.length && !category?.length)
  )
    return [];
  const out: ProductCardData[] = [];
  for (let page = 1; out.length < MAX_ITEMS && page <= 13; page++) {
    const res = await listProducts({ brand, category, max: rule.price_max, sort: "new", page });
    out.push(...res.items);
    if (page >= res.pageCount) break;
  }
  const since = rule.only_new_days ? Date.now() - rule.only_new_days * 86_400_000 : null;
  return out
    .filter((p) => (rule.min_save_pct ? (p.price.savePct ?? 0) >= rule.min_save_pct : true))
    .filter((p) => (since ? p.publishedAt && new Date(p.publishedAt).getTime() >= since : true))
    .slice(0, MAX_ITEMS);
}

/** Barang dalam koleksi, urutan sesuai admin (manual) atau terbaru (pintar). */
export async function listCollectionItems(c: Collection): Promise<ProductCardData[]> {
  if (c.kind === "smart") return c.rule ? smartItems(c.rule) : [];
  const ids = await manualIds(c.id);
  const items = await getProductsByIds(ids);
  const order = new Map(ids.map((id, i) => [id, i]));
  return items.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
}

/** Filter kategori dan urutan atas daftar koleksi yang sudah ada di memori. Fungsi murni. */
export function applyCollectionView(
  items: ProductCardData[],
  view: { category?: string[]; sort: "new" | "price_asc" | "price_desc" | "save" },
): ProductCardData[] {
  const list = view.category?.length
    ? items.filter((p) => view.category!.includes(p.category.slug))
    : items.slice();
  if (view.sort === "price_asc") list.sort((a, b) => a.price.effective - b.price.effective);
  else if (view.sort === "price_desc") list.sort((a, b) => b.price.effective - a.price.effective);
  else if (view.sort === "save")
    list.sort((a, b) => (b.price.savePct ?? -1) - (a.price.savePct ?? -1));
  return list;
}
