import { z } from "zod";
import { createPublicClient } from "../supabase/public";
import { fixturesEnabled } from "../fixtures";
import { fixturePromotions } from "../fixtures/promotions";
import { applyPricePromotions, isPriceKind, isPromotionLive, type Promotion } from "../promotions";
import type { ProductCardData } from "./products";
import { TAGS, cached } from "./cache";

export const promotionRow = z.object({
  id: z.uuid(),
  name: z.string(),
  kind: z.enum(["fee_waiver", "fee_percent_off", "price_percent_off", "price_amount_off"]),
  value: z.number().int(),
  scope: z.enum(["all", "brand", "category", "collection", "product"]),
  scope_ids: z.array(z.uuid()),
  priority: z.number().int(),
  stackable: z.boolean(),
  starts_at: z.string().nullable(),
  ends_at: z.string().nullable(),
  is_active: z.boolean(),
});

export function toPromotion(r: z.infer<typeof promotionRow>): Promotion {
  return {
    id: r.id,
    name: r.name,
    kind: r.kind,
    value: r.value,
    scope: r.scope,
    scopeIds: r.scope_ids,
    priority: r.priority,
    stackable: r.stackable,
    startsAt: r.starts_at,
    endsAt: r.ends_at,
    isActive: r.is_active,
  };
}

/**
 * Promosi potongan harga yang aktif. RLS publik hanya memperlihatkan yang sedang tayang, tapi jadwal
 * dicek lagi di `applyPricePromotions` karena hasil ini di-cache 60 detik.
 * Cakupan koleksi hanya mengenali koleksi manual (anggotanya dibaca dari `collection_products`).
 */
async function getPricePromotionsUncached(): Promise<Promotion[]> {
  const db = createPublicClient();
  const { data, error } = await db
    .from("promotions")
    .select("id,name,kind,value,scope,scope_ids,priority,stackable,starts_at,ends_at,is_active")
    .eq("is_active", true)
    .in("kind", ["price_percent_off", "price_amount_off"])
    .order("priority");
  if (error) throw error;
  const promos = z
    .array(promotionRow)
    .parse(data ?? [])
    .map(toPromotion);

  const collectionIds = [
    ...new Set(promos.filter((p) => p.scope === "collection").flatMap((p) => p.scopeIds)),
  ];
  if (collectionIds.length === 0) return promos;
  const members = await db
    .from("collection_products")
    .select("collection_id,product_id")
    .in("collection_id", collectionIds);
  if (members.error) throw members.error;
  const byCollection = new Map<string, string[]>();
  for (const m of members.data ?? []) {
    byCollection.set(m.collection_id, [...(byCollection.get(m.collection_id) ?? []), m.product_id]);
  }
  return promos.map((p) =>
    p.scope === "collection"
      ? { ...p, collectionProductIds: p.scopeIds.flatMap((id) => byCollection.get(id) ?? []) }
      : p,
  );
}

export function getPricePromotions(): Promise<Promotion[]> {
  if (fixturesEnabled())
    return Promise.resolve(fixturePromotions.filter((p) => isPriceKind(p.kind)));
  return cached(getPricePromotionsUncached, ["price-promotions"], {
    tags: [TAGS.marketing],
    revalidate: 60,
  })();
}

/** Menerapkan promosi harga ke satu atau banyak kartu. Dihitung di server pada setiap pembacaan. */
export async function withPricePromotions<T extends ProductCardData>(item: T): Promise<T>;
export async function withPricePromotions<T extends ProductCardData>(items: T[]): Promise<T[]>;
export async function withPricePromotions<T extends ProductCardData>(
  input: T | T[],
): Promise<T | T[]> {
  const promos = await getPricePromotions();
  const now = new Date();
  if (!promos.some((p) => isPromotionLive(p, now))) return input;
  return Array.isArray(input)
    ? input.map((c) => applyPricePromotions(c, promos, now))
    : applyPricePromotions(input, promos, now);
}
