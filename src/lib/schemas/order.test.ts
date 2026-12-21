import { describe, expect, it } from "vitest";
import { createOrderSchema } from "./order";

const base = {
  name: "Rani",
  whatsapp: "0812 3456 7890",
  consentPrivacy: true,
  items: [{ productId: "00000000-0000-4000-8000-000000000001", size: "40", qty: 2 }],
  idempotencyKey: "idem-12345678",
};

describe("createOrderSchema", () => {
  it("normalizes the WhatsApp number and defaults to pickup", () => {
    const r = createOrderSchema.parse(base);
    expect(r.whatsapp).toBe("6281234567890");
    expect(r.fulfillment).toBe("pickup");
    expect(r.marketingOptIn).toBe(false);
  });
  it("needs consent", () => {
    expect(createOrderSchema.safeParse({ ...base, consentPrivacy: false }).success).toBe(false);
  });
  it("rejects a short number with the buyer-facing message", () => {
    const r = createOrderSchema.safeParse({ ...base, whatsapp: "0812 3456" });
    expect(r.success).toBe(false);
    expect(JSON.stringify(r.error?.issues)).toContain("Nomor belum lengkap");
  });
  it("needs an address for courier and instant", () => {
    expect(createOrderSchema.safeParse({ ...base, fulfillment: "courier" }).success).toBe(false);
    const ok = createOrderSchema.safeParse({
      ...base,
      fulfillment: "instant",
      address: {
        recipient: "Rani",
        street: "Jl. Contoh Raya 12",
        city: "Tangerang Selatan",
        postalCode: "15310",
      },
    });
    expect(ok.success).toBe(true);
  });
  it("rejects a filled honeypot and an over-long note", () => {
    expect(createOrderSchema.safeParse({ ...base, website: "http://spam" }).success).toBe(false);
    expect(createOrderSchema.safeParse({ ...base, note: "x".repeat(301) }).success).toBe(false);
  });
  it("never carries a price field through", () => {
    const r = createOrderSchema.parse({ ...base, unitPrice: 1, total: 1 });
    expect("unitPrice" in r).toBe(false);
    expect("total" in r).toBe(false);
  });
});
