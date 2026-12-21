import { describe, expect, it } from "vitest";
import { promotionInputSchema } from "./promotion";

const ok = {
  name: "Weekend sale",
  kind: "price_percent_off",
  value: 10,
  scope: "all",
  scopeIds: [],
  priority: 100,
  stackable: false,
  isActive: true,
  startsAt: "",
  endsAt: "",
};
const msg = (v: unknown) => {
  const r = promotionInputSchema.safeParse(v);
  return r.success ? null : r.error.issues[0]!.message;
};

describe("promotionInputSchema", () => {
  it("accepts a valid promotion and turns blank dates into null", () => {
    const r = promotionInputSchema.parse(ok);
    expect(r.startsAt).toBeNull();
    expect(r.endsAt).toBeNull();
  });
  it("limits percent and amount ranges", () => {
    expect(msg({ ...ok, value: 95 })).toMatch(/1 sampai 90/);
    expect(msg({ ...ok, kind: "price_amount_off", value: 500 })).toMatch(/Rp1.000/);
  });
  it("requires items unless the scope is all", () => {
    expect(msg({ ...ok, scope: "brand" })).toMatch(/minimal satu/);
  });
  it("rejects an end before the start", () => {
    expect(
      msg({ ...ok, startsAt: "2026-12-25T00:00:00+07:00", endsAt: "2026-12-24T00:00:00+07:00" }),
    ).toMatch(/setelah mulai/);
  });
  it("rejects fee promotions here", () => {
    expect(msg({ ...ok, kind: "fee_waiver" })).not.toBeNull();
  });
});
