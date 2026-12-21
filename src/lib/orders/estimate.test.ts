import { describe, expect, it } from "vitest";
import { estimateOrder } from "./estimate";
import type { PromoCodeRule } from "./promo-code";
import { evaluatePromoCode, normalizeCode } from "./promo-code";

const lines = [
  { unitPrice: 610_000, unitFee: 100_000, qty: 2 },
  { unitPrice: 950_000, unitFee: 150_000, qty: 1 },
];
const rule = (over: Partial<PromoCodeRule> = {}): PromoCodeRule => ({
  code: "TAHUNBARU",
  kind: "price_amount_off",
  value: 100_000,
  minSubtotal: 1_500_000,
  maxUses: 50,
  usedCount: 12,
  perCustomerLimit: 1,
  startsAt: null,
  endsAt: null,
  isActive: true,
  ...over,
});

describe("estimateOrder", () => {
  it("sums price and fee without a code", () => {
    const e = estimateOrder(lines, null);
    expect(e).toMatchObject({ subtotal: 2_170_000, fee: 350_000, discount: 0, total: 2_170_000 });
  });
  it("applies an amount code", () => {
    const e = estimateOrder(lines, rule(), { codeGiven: true });
    expect(e.discount).toBe(100_000);
    expect(e.total).toBe(2_070_000);
    expect(e.promo?.code).toBe("TAHUNBARU");
  });
  it("waives the whole fee", () => {
    const e = estimateOrder(lines, rule({ kind: "fee_waiver", value: 0, minSubtotal: null }), {
      codeGiven: true,
    });
    expect(e.discount).toBe(350_000);
  });
  it("rounds percent codes to Rp1.000 and caps at the subtotal", () => {
    const e = estimateOrder(
      lines,
      rule({ kind: "price_percent_off", value: 10, minSubtotal: null }),
      { codeGiven: true },
    );
    expect(e.discount).toBe(217_000);
    const big = estimateOrder(lines, rule({ value: 99_000_000, minSubtotal: null }), {
      codeGiven: true,
    });
    expect(big.discount).toBe(2_170_000);
    expect(big.total).toBe(0);
  });
  it("keeps the total when the code is bad and reports why", () => {
    const e = estimateOrder(lines, null, { codeGiven: true });
    expect(e.total).toBe(2_170_000);
    expect(e.promoError).toMatch(/tidak ditemukan/);
  });
});

describe("evaluatePromoCode errors", () => {
  const ctx = { subtotal: 2_000_000, fee: 0, now: new Date("2026-12-21T00:00:00Z") };
  it("covers every error message", () => {
    expect(evaluatePromoCode(rule({ minSubtotal: 2_500_000 }), ctx)).toEqual({
      ok: false,
      error: "Belanja minimum Rp2.500.000 untuk kode ini.",
    });
    expect(evaluatePromoCode(rule({ maxUses: 12 }), ctx)).toEqual({
      ok: false,
      error: "Kode sudah habis dipakai.",
    });
    expect(evaluatePromoCode(rule({ endsAt: "2026-12-01T00:00:00Z" }), ctx)).toEqual({
      ok: false,
      error: "Kode sudah berakhir.",
    });
    expect(evaluatePromoCode(rule({ startsAt: "2026-12-28T00:00:00Z" }), ctx)).toMatchObject({
      ok: false,
      error: expect.stringMatching(/^Kode belum berlaku\. Mulai /),
    });
    expect(evaluatePromoCode(rule({ isActive: false }), ctx)).toMatchObject({ ok: false });
    expect(evaluatePromoCode(rule(), { ...ctx, usedByCustomer: 1 })).toEqual({
      ok: false,
      error: "Kode ini sudah kamu pakai.",
    });
  });
  it("normalizes what the buyer types", () => {
    expect(normalizeCode("  tahun baru ")).toBe("TAHUNBARU");
  });
});
