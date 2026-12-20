import { describe, expect, it } from "vitest";
import {
  allocateSlug,
  mapSheetRows,
  mapStatus,
  stripBrandPrefix,
  summarize,
  upgradeImageUrl,
} from "./sheet-map";

const real = {
  brand: "Adidas",
  category: "Shoes",
  product: "Adidas Campus 00s",
  variant: "Green",
  "ori store price": 1700000,
  "discounted store price": 510000,
  fee: 100000,
  "selling price": 610000,
  "e-commerce price": 1800000,
  link: "",
  id: "JMSMQBNSL353",
  images: "https://lh3.googleusercontent.com/d/148AjHU155T9R-fNpGLrwze-1zxtEkOWX=w1200",
  status: "tampil",
};

describe("mapSheetRows", () => {
  it("maps a real row", () => {
    const { products, skipped } = mapSheetRows([real]);
    expect(skipped).toEqual([]);
    expect(products[0]).toMatchObject({
      legacyId: "JMSMQBNSL353",
      brandName: "Adidas",
      name: "Campus 00s",
      color: "Green",
      categorySlug: "sneakers",
      storePrice: 1700000,
      storeSalePrice: 510000,
      fee: 100000,
      sellingPrice: 610000,
      ecommercePrice: 1800000,
      ecommerceUrl: null,
      targetStatus: "available",
      slug: "adidas-campus-00s-green",
      needsReview: false,
    });
    expect(products[0]?.imageUrl).toMatch(/=w1600$/);
  });

  it("skips unusable rows with a reason", () => {
    const r = mapSheetRows([
      { ...real, id: "A", brand: "" },
      { ...real, id: "B", "selling price": 0 },
      { ...real, id: "C", "selling price": "abc" },
      { ...real, id: "D", category: "Hat" },
      { ...real, id: "" },
    ]);
    expect(r.products).toHaveLength(0);
    expect(r.skipped.map((s) => s.reason)).toEqual([
      "Merek atau nama kosong",
      "Harga jual kosong, 0, atau bukan angka",
      "Harga jual kosong, 0, atau bukan angka",
      'Kategori tidak dikenal: "Hat"',
      "ID kosong",
    ]);
  });

  it("imports empty status as draft for review, never published", () => {
    const { products } = mapSheetRows([{ ...real, status: "" }]);
    expect(products[0]).toMatchObject({ targetStatus: "draft", needsReview: true });
  });

  it("flags a store sale price above store price and clears it", () => {
    const { products } = mapSheetRows([
      { ...real, "ori store price": 400000, "discounted store price": 510000 },
    ]);
    expect(products[0]).toMatchObject({
      storeSalePrice: null,
      targetStatus: "draft",
      needsReview: true,
    });
  });

  it("flags odd pricing but still imports", () => {
    const { products } = mapSheetRows([{ ...real, "selling price": 100000 }]);
    expect(products[0]?.warnings.join()).toContain("Harga janggal");
    expect(products[0]?.targetStatus).toBe("available");
  });

  it("treats empty ecommerce price and invalid link as null", () => {
    const { products } = mapSheetRows([{ ...real, "e-commerce price": "", link: "bukan url" }]);
    expect(products[0]).toMatchObject({ ecommercePrice: null, ecommerceUrl: null });
    expect(
      mapSheetRows([{ ...real, link: "https://shop.example/x" }]).products[0]?.ecommerceUrl,
    ).toBe("https://shop.example/x");
  });

  it("merges identical duplicate ids and suffixes different ones", () => {
    const merged = mapSheetRows([real, { ...real }]);
    expect(merged.products).toHaveLength(1);
    expect(merged.merged).toHaveLength(1);

    const diff = mapSheetRows([real, { ...real, variant: "Black" }]);
    expect(diff.products.map((p) => p.legacyId)).toEqual(["JMSMQBNSL353", "JMSMQBNSL353-2"]);
    expect(diff.products.every((p) => p.needsReview)).toBe(true);
  });

  it("keeps slugs unique and reports collisions", () => {
    const r = mapSheetRows([real, { ...real, id: "OTHER" }]);
    expect(r.products.map((p) => p.slug)).toEqual([
      "adidas-campus-00s-green",
      "adidas-campus-00s-green-2",
    ]);
    expect(r.slugChanges).toEqual([
      { legacyId: "OTHER", wanted: "adidas-campus-00s-green", got: "adidas-campus-00s-green-2" },
    ]);
  });

  it("keeps the existing slug on re-runs", () => {
    const r = mapSheetRows([real], { existingSlugs: new Map([["JMSMQBNSL353", "custom-slug"]]) });
    expect(r.products[0]?.slug).toBe("custom-slug");
  });

  it("summarizes", () => {
    const r = mapSheetRows([
      real,
      { ...real, id: "X", status: "" },
      { ...real, id: "Y", brand: "" },
    ]);
    expect(summarize(3, r)).toMatchObject({
      total: 3,
      toImport: 2,
      skipped: 1,
      byStatus: { available: 1, hidden: 0, draft: 1 },
      needsReview: 1,
    });
  });
});

describe("helpers", () => {
  it("strips brand prefix only as a whole word", () => {
    expect(stripBrandPrefix("Adidas Campus 00s", "Adidas")).toBe("Campus 00s");
    expect(stripBrandPrefix("Adidasx Campus", "Adidas")).toBe("Adidasx Campus");
    expect(stripBrandPrefix("  Nike   Dunk ", "nike")).toBe("Dunk");
  });
  it("maps status", () => {
    expect(mapStatus("tampil").status).toBe("available");
    expect(mapStatus("Sembunyi").status).toBe("hidden");
    expect(mapStatus(undefined)).toEqual({ status: "draft", review: true });
  });
  it("upgrades the image width", () => {
    expect(upgradeImageUrl("https://x/d/abc=w1200")).toBe("https://x/d/abc=w1600");
    expect(upgradeImageUrl("https://x/d/abc")).toBe("https://x/d/abc");
  });
  it("allocates slugs", () => {
    expect(allocateSlug("a", new Set(["a", "a-2"]))).toBe("a-3");
    expect(allocateSlug("", new Set())).toBe("produk");
  });
});
