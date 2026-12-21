import { describe, expect, it } from "vitest";
import { fixtureCatalog } from "../fixtures";
import { applyCollectionView } from "./collections";

describe("applyCollectionView", () => {
  it("keeps admin order for new and does not mutate the input", () => {
    const before = fixtureCatalog.map((p) => p.id);
    const out = applyCollectionView(fixtureCatalog, { sort: "new" });
    expect(out.map((p) => p.id)).toEqual(before);
    expect(out).not.toBe(fixtureCatalog);
  });

  it("filters by category and sorts by price", () => {
    const out = applyCollectionView(fixtureCatalog, { category: ["bags"], sort: "price_asc" });
    expect(out.length).toBeGreaterThan(0);
    expect(out.every((p) => p.category.slug === "bags")).toBe(true);
    const prices = out.map((p) => p.price.effective);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  it("sorts by the biggest saving first", () => {
    const out = applyCollectionView(fixtureCatalog, { sort: "save" });
    const s = out.map((p) => p.price.savePct ?? -1);
    expect(s).toEqual([...s].sort((a, b) => b - a));
  });
});
