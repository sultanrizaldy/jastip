import { describe, expect, it } from "vitest";
import { priceWarnings, slugify } from "./slug";

describe("slugify", () => {
  it("joins parts and strips symbols", () => {
    expect(slugify("Adidas", "Campus 00s", "Green")).toBe("adidas-campus-00s-green");
    expect(slugify("Charles & Keith", "Quilted Bag")).toBe("charles-and-keith-quilted-bag");
  });
  it("removes accents and edge hyphens", () => {
    expect(slugify("  Crème  ", "!!Brûlée!! ")).toBe("creme-brulee");
  });
  it("skips empty parts and caps length without a trailing hyphen", () => {
    expect(slugify("Nike", null, "")).toBe("nike");
    expect(slugify("a".repeat(99), "b c").endsWith("-")).toBe(false);
  });
});

describe("priceWarnings", () => {
  it("warns when selling price is below store price plus fee", () => {
    expect(
      priceWarnings({
        storePrice: 500_000,
        fee: 100_000,
        sellingPrice: 550_000,
        ecommercePrice: null,
      }),
    ).toHaveLength(1);
  });
  it("warns on implausible savings", () => {
    expect(
      priceWarnings({
        storePrice: 100_000,
        fee: 0,
        sellingPrice: 100_000,
        ecommercePrice: 5_000_000,
      }),
    ).toHaveLength(1);
  });
  it("is quiet for normal prices", () => {
    expect(
      priceWarnings({
        storePrice: 500_000,
        fee: 100_000,
        sellingPrice: 610_000,
        ecommercePrice: 800_000,
      }),
    ).toEqual([]);
  });
});
