import { describe, expect, it } from "vitest";
import { fixtureCatalog } from "./fixtures";
import { applyPricePromotions, priceAfter, promotionImpact, type Promotion } from "./promotions";

const card = fixtureCatalog.find((p) => p.status === "available")!;
const base = card.price.effective;

const promo = (over: Partial<Promotion> = {}): Promotion => ({
  id: "p1",
  name: "Contoh",
  kind: "price_percent_off",
  value: 10,
  scope: "all",
  scopeIds: [],
  priority: 100,
  stackable: false,
  startsAt: null,
  endsAt: null,
  isActive: true,
  ...over,
});

describe("priceAfter", () => {
  it("rounds percent promos to the nearest Rp1.000 and never goes below the floor", () => {
    expect(priceAfter(1_199_000, promo())).toBe(1_079_000);
    expect(priceAfter(500, promo({ kind: "price_amount_off", value: 9_999 }))).toBe(500);
    expect(priceAfter(5_000, promo({ kind: "price_amount_off", value: 9_999 }))).toBe(1_000);
  });
});

describe("applyPricePromotions", () => {
  it("lowers the effective price and keeps the selling price for strike-through", () => {
    const out = applyPricePromotions(card, [promo()]);
    expect(out.price.effective).toBeLessThan(base);
    expect(out.price.selling).toBe(card.price.selling);
    expect(out.price.promoActive).toBe(true);
  });

  it("ignores inactive, scheduled, ended and out-of-scope promotions", () => {
    const now = new Date("2026-12-20T00:00:00Z");
    const future = promo({ startsAt: "2026-12-25T00:00:00Z" });
    const past = promo({ endsAt: "2026-12-19T00:00:00Z" });
    const off = promo({ isActive: false });
    const other = promo({ scope: "brand", scopeIds: ["not-this-brand"] });
    for (const p of [future, past, off, other])
      expect(applyPricePromotions(card, [p], now).price.effective).toBe(base);
  });

  it("without stackable only the best single promotion applies", () => {
    const a = promo({ id: "a", value: 10 });
    const b = promo({ id: "b", value: 20, name: "B" });
    const out = applyPricePromotions(card, [a, b]);
    expect(out.price.effective).toBe(priceAfter(base, b));
  });

  it("stackable promotions apply after the best single one", () => {
    const single = promo({ id: "a", value: 10 });
    const stack = promo({ id: "s", kind: "price_amount_off", value: 50_000, stackable: true });
    const out = applyPricePromotions(card, [single, stack]);
    expect(out.price.effective).toBe(priceAfter(priceAfter(base, single), stack));
  });

  it("matches brand, category, product and collection scopes", () => {
    const by = (p: Partial<Promotion>) =>
      applyPricePromotions(card, [promo(p)]).price.effective < base;
    expect(by({ scope: "brand", scopeIds: [card.brand.id] })).toBe(true);
    expect(by({ scope: "category", scopeIds: [card.category.id] })).toBe(true);
    expect(by({ scope: "product", scopeIds: [card.id] })).toBe(true);
    expect(by({ scope: "collection", scopeIds: ["c"], collectionProductIds: [card.id] })).toBe(
      true,
    );
    expect(by({ scope: "collection", scopeIds: ["c"], collectionProductIds: [] })).toBe(false);
  });

  it("fee promotions never change the item price", () => {
    expect(
      applyPricePromotions(card, [promo({ kind: "fee_waiver", value: 0 })]).price.effective,
    ).toBe(base);
  });

  it("leaves hidden or draft products alone", () => {
    const hidden = { ...card, status: "hidden" as const };
    expect(applyPricePromotions(hidden, [promo()])).toBe(hidden);
  });
});

describe("promotionImpact", () => {
  it("counts affected products, gives an example and lists overlaps", () => {
    const mine = promo({ scope: "brand", scopeIds: [card.brand.id] });
    const clash = promo({ id: "p2", name: "Diskon lain" });
    const r = promotionImpact(mine, fixtureCatalog, [mine, clash]);
    expect(r.count).toBeGreaterThan(0);
    expect(r.example!.after).toBeLessThan(r.example!.before);
    expect(r.overlaps).toEqual(["Diskon lain"]);
  });
});
