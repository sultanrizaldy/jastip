import { savePercent } from "./pricing";
import type { ProductCardData } from "./queries/products";

/**
 * Mesin promosi potongan harga (MARKETING 4). Murni dan tanpa efek samping; server memanggilnya setiap
 * kali harga dibaca, jadi harga dari klien tidak pernah dipercaya.
 * Promo fee (gratis fee, potongan fee) dihitung di Titipan, bukan di harga barang, dan belum dihubungkan.
 */
export const PRICE_KINDS = ["price_percent_off", "price_amount_off"] as const;
export type PriceKind = (typeof PRICE_KINDS)[number];

export interface Promotion {
  id: string;
  name: string;
  kind: "fee_waiver" | "fee_percent_off" | "price_percent_off" | "price_amount_off";
  value: number;
  scope: "all" | "brand" | "category" | "collection" | "product";
  scopeIds: string[];
  /** Untuk cakupan koleksi: id produk anggota, diselesaikan saat promosi dimuat. */
  collectionProductIds?: string[];
  priority: number;
  stackable: boolean;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
}

/** Harga tidak pernah jatuh di bawah ini, supaya promo yang salah isi tidak membuat barang gratis. */
export const MIN_PRICE = 1000;

export const isPriceKind = (k: Promotion["kind"]): k is PriceKind =>
  (PRICE_KINDS as readonly string[]).includes(k);

export function isPromotionLive(p: Promotion, now: Date = new Date()): boolean {
  if (!p.isActive) return false;
  const t = now.getTime();
  if (p.startsAt && Date.parse(p.startsAt) > t) return false;
  if (p.endsAt && Date.parse(p.endsAt) <= t) return false;
  return true;
}

export function matchesScope(
  card: Pick<ProductCardData, "id" | "brand" | "category">,
  p: Pick<Promotion, "scope" | "scopeIds" | "collectionProductIds">,
): boolean {
  switch (p.scope) {
    case "all":
      return true;
    case "brand":
      return p.scopeIds.includes(card.brand.id);
    case "category":
      return p.scopeIds.includes(card.category.id);
    case "product":
      return p.scopeIds.includes(card.id);
    case "collection":
      return (p.collectionProductIds ?? []).includes(card.id);
  }
}

/** Harga setelah satu promosi. Persen dibulatkan ke Rp1.000 terdekat; nominal persis. */
export function priceAfter(price: number, p: Pick<Promotion, "kind" | "value">): number {
  const next =
    p.kind === "price_percent_off"
      ? Math.round((price * (100 - p.value)) / 100 / 1000) * 1000
      : price - p.value;
  if (price <= MIN_PRICE) return price;
  return Math.max(MIN_PRICE, Math.min(price, next));
}

/**
 * Menerapkan promosi harga yang berlaku. Tanpa `stackable` hanya satu yang berlaku, yaitu yang memberi
 * harga terendah (seri: prioritas terkecil). Yang `stackable` ditumpuk sesudahnya menurut prioritas.
 */
export function applyPricePromotions<T extends ProductCardData>(
  card: T,
  promotions: readonly Promotion[],
  now: Date = new Date(),
): T {
  if (card.status !== "available" && card.status !== "sold_out") return card;
  const base = card.price.effective;
  const applicable = promotions
    .filter((p) => isPriceKind(p.kind) && isPromotionLive(p, now) && matchesScope(card, p))
    .sort((a, b) => a.priority - b.priority || a.name.localeCompare(b.name));
  if (applicable.length === 0) return card;

  let price = base;
  const applied: Promotion[] = [];
  const single = applicable
    .filter((p) => !p.stackable)
    .map((p) => ({ p, price: priceAfter(base, p) }))
    .sort((a, b) => a.price - b.price || a.p.priority - b.p.priority)[0];
  if (single && single.price < price) {
    price = single.price;
    applied.push(single.p);
  }
  for (const p of applicable.filter((x) => x.stackable)) {
    const next = priceAfter(price, p);
    if (next < price) {
      price = next;
      applied.push(p);
    }
  }
  if (price >= base) return card;

  const ends = applied.map((p) => p.endsAt).filter((e): e is string => Boolean(e));
  const promoPct = Math.round((1 - price / card.price.selling) * 100);
  return {
    ...card,
    price: {
      ...card.price,
      effective: price,
      promoActive: true,
      promoEndsAt: ends.length ? ends.sort()[0]! : card.price.promoEndsAt,
      discountPct: Math.max(card.price.discountPct ?? 0, promoPct) || null,
      savePct: savePercent(price, card.price.ecommerce),
    },
  };
}

export interface PromotionImpact {
  count: number;
  /** Contoh: harga sebelum dan sesudah untuk satu produk yang terdampak. */
  example: { name: string; before: number; after: number } | null;
  /** Promosi aktif lain yang menjangkau produk yang sama. */
  overlaps: string[];
}

/** Pratinjau dampak promosi (ADMIN 8): berapa produk terdampak, contoh harga, dan tabrakan. */
export function promotionImpact(
  promo: Promotion,
  catalog: readonly ProductCardData[],
  others: readonly Promotion[],
): PromotionImpact {
  const hit = catalog.filter(
    (c) => (c.status === "available" || c.status === "sold_out") && matchesScope(c, promo),
  );
  const first = hit.find((c) => c.status === "available") ?? hit[0];
  const overlapNames = new Set<string>();
  for (const o of others) {
    if (o.id === promo.id || !isPriceKind(o.kind) || !o.isActive) continue;
    if (hit.some((c) => matchesScope(c, o))) overlapNames.add(o.name);
  }
  return {
    count: hit.length,
    example: first
      ? {
          name: `${first.brand.name} ${first.name}`,
          before: first.price.effective,
          after: priceAfter(first.price.effective, promo),
        }
      : null,
    overlaps: [...overlapNames],
  };
}
