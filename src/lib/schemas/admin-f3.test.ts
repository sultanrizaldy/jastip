import { describe, expect, it } from "vitest";
import { batchInputSchema, promoCodeInputSchema } from "./admin-f3";

const batch = {
  name: "Batch 13",
  status: "planned",
  opensAt: "2026-12-28T02:00:00.000Z",
  closesAt: "2027-01-09T11:00:00.000Z",
  visitDate: "2027-01-10",
  note: null,
};

describe("batchInputSchema", () => {
  it("accepts a valid batch", () => {
    expect(batchInputSchema.safeParse(batch).success).toBe(true);
  });
  it("rejects a closing time before the opening time", () => {
    const r = batchInputSchema.safeParse({ ...batch, closesAt: batch.opensAt });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0]!.path[0]).toBe("closesAt");
  });
  it("rejects an empty name and an overlong note", () => {
    expect(batchInputSchema.safeParse({ ...batch, name: " " }).success).toBe(false);
    expect(batchInputSchema.safeParse({ ...batch, note: "x".repeat(281) }).success).toBe(false);
  });
});

describe("promoCodeInputSchema", () => {
  const code = { code: "tahunbaru", kind: "price_amount_off", value: 100_000, isActive: true };
  it("uppercases the code", () => {
    const r = promoCodeInputSchema.parse(code);
    expect(r.code).toBe("TAHUNBARU");
  });
  it("rejects spaces and odd characters in the code", () => {
    expect(promoCodeInputSchema.safeParse({ ...code, code: "tahun baru" }).success).toBe(false);
    expect(promoCodeInputSchema.safeParse({ ...code, code: "ab" }).success).toBe(false);
  });
  it("needs a value unless it waives the fee, and caps percent at 100", () => {
    expect(promoCodeInputSchema.safeParse({ ...code, value: 0 }).success).toBe(false);
    expect(
      promoCodeInputSchema.safeParse({ code: "GRATIS", kind: "fee_waiver", value: 0 }).success,
    ).toBe(true);
    expect(
      promoCodeInputSchema.safeParse({ ...code, kind: "price_percent_off", value: 101 }).success,
    ).toBe(false);
  });
  it("rejects an end date before the start date", () => {
    const r = promoCodeInputSchema.safeParse({
      ...code,
      startsAt: "2027-01-09T00:00:00.000Z",
      endsAt: "2026-12-28T00:00:00.000Z",
    });
    expect(r.success).toBe(false);
  });
});

import { paymentSettingsSchema } from "./admin-f3";

describe("paymentSettingsSchema", () => {
  const ok = {
    banks: [{ bank: "BCA", number: "123 456 7890", holder: "Nama Pemilik" }],
    deadlineHours: 24,
    note: null,
  };
  it("accepts a valid setup and allows no bank yet", () => {
    expect(paymentSettingsSchema.safeParse(ok).success).toBe(true);
    expect(paymentSettingsSchema.safeParse({ ...ok, banks: [] }).success).toBe(true);
  });
  it("rejects letters in the account number and more than four banks", () => {
    expect(
      paymentSettingsSchema.safeParse({ ...ok, banks: [{ ...ok.banks[0]!, number: "12AB 34" }] })
        .success,
    ).toBe(false);
    expect(
      paymentSettingsSchema.safeParse({ ...ok, banks: Array(5).fill(ok.banks[0]) }).success,
    ).toBe(false);
  });
  it("keeps the payment deadline between one hour and seven days", () => {
    expect(paymentSettingsSchema.safeParse({ ...ok, deadlineHours: 0 }).success).toBe(false);
    expect(paymentSettingsSchema.safeParse({ ...ok, deadlineHours: 169 }).success).toBe(false);
  });
});
