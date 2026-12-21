import { describe, expect, it } from "vitest";
import { collectionInputSchema, collectionRule } from "./collection";

const base = {
  title: "Year-end sale",
  slug: "year-end-sale",
  subtitle: "",
  kind: "manual",
  productIds: [],
  priceMax: "",
  minSavePct: "",
  onlyNewDays: "",
  startsAt: "",
  endsAt: "",
  isActive: false,
  sortOrder: 0,
  seoTitle: "",
  seoDescription: "",
};
const msg = (v: unknown) => {
  const r = collectionInputSchema.safeParse(v);
  return r.success ? null : r.error.issues[0]!.message;
};

describe("collectionInputSchema", () => {
  it("accepts a manual collection and nulls blank optionals", () => {
    const r = collectionInputSchema.parse(base);
    expect(r.subtitle).toBeNull();
    expect(r.priceMax).toBeNull();
  });
  it("rejects a bad slug and an end before the start", () => {
    expect(msg({ ...base, slug: "Year End" })).toMatch(/huruf kecil/);
    expect(
      msg({ ...base, startsAt: "2026-12-25T00:00:00+07:00", endsAt: "2026-12-24T00:00:00+07:00" }),
    ).toMatch(/setelah mulai/);
  });
  it("a smart collection needs at least one rule", () => {
    expect(msg({ ...base, kind: "smart" })).toMatch(/minimal satu aturan/);
    expect(msg({ ...base, kind: "smart", minSavePct: "25" })).toBeNull();
  });
  it("builds the stored rule from filled fields only", () => {
    const v = collectionInputSchema.parse({
      ...base,
      kind: "smart",
      minSavePct: "25",
      onlyNewDays: "14",
    });
    expect(collectionRule(v)).toEqual({ min_save_pct: 25, only_new_days: 14 });
  });
});
