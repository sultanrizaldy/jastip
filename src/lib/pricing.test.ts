import { describe, expect, it } from "vitest";
import {
  effectivePrice,
  estimateTotal,
  isPromoActive,
  savePercent,
  suggestSellingPrice,
} from "./pricing";

const base = { sellingPrice: 750_000, promoPrice: null, promoStartsAt: null, promoEndsAt: null };
const promo = {
  ...base,
  promoPrice: 600_000,
  promoStartsAt: "2026-12-20T00:00:00Z",
  promoEndsAt: "2026-12-25T00:00:00Z",
};

describe("promo", () => {
  it("is active only inside the window (end exclusive)", () => {
    expect(isPromoActive(promo, new Date("2026-12-19T23:59:59Z"))).toBe(false);
    expect(isPromoActive(promo, new Date("2026-12-20T00:00:00Z"))).toBe(true);
    expect(isPromoActive(promo, new Date("2026-12-24T23:59:59Z"))).toBe(true);
    expect(isPromoActive(promo, new Date("2026-12-25T00:00:00Z"))).toBe(false);
  });
  it("is never active without a price or a full window", () => {
    expect(isPromoActive(base)).toBe(false);
    expect(isPromoActive({ ...promo, promoEndsAt: null })).toBe(false);
  });
  it("picks the effective price", () => {
    expect(effectivePrice(promo, new Date("2026-12-21T00:00:00Z"))).toBe(600_000);
    expect(effectivePrice(promo, new Date("2026-12-30T00:00:00Z"))).toBe(750_000);
  });
});

describe("suggestSellingPrice", () => {
  it("uses the sale price when present", () => {
    expect(suggestSellingPrice(1_000_000, 700_000, 50_000)).toBe(750_000);
    expect(suggestSellingPrice(1_000_000, null, 50_000)).toBe(1_050_000);
  });
});

describe("savePercent", () => {
  it("matches the database generated column", () => {
    expect(savePercent(750_000, 2_200_000)).toBe(66);
    expect(savePercent(750_000, 750_000)).toBeNull();
    expect(savePercent(750_000, null)).toBeNull();
    expect(savePercent(750_000, 0)).toBeNull();
  });
});

describe("estimateTotal", () => {
  it("sums quantity times unit price", () => {
    expect(
      estimateTotal([
        { unitPrice: 610_000, qty: 1 },
        { unitPrice: 950_000, qty: 2 },
      ]),
    ).toBe(2_510_000);
    expect(estimateTotal([])).toBe(0);
  });
});
