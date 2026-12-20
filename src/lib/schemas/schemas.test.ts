import { describe, expect, it } from "vitest";
import { parseCatalogFilters, serializeCatalogFilters } from "./filters";
import { productInputSchema } from "./product";
import { brandInputSchema, categoryInputSchema, tagInputSchema } from "./taxonomy";
import { titipanSchema } from "./titipan";

describe("catalog filters", () => {
  it("parses a clean query and applies defaults", () => {
    expect(parseCatalogFilters({})).toEqual({ sort: "new", page: 1 });
    const f = parseCatalogFilters({
      brand: "Nike,adidas",
      size: "40, 41",
      min: "100000",
      sort: "save",
      page: "2",
    });
    expect(f).toMatchObject({
      brand: ["nike", "adidas"],
      size: ["40", "41"],
      min: 100000,
      sort: "save",
      page: 2,
    });
  });
  it("drops invalid values instead of failing", () => {
    const f = parseCatalogFilters({ sort: "hack", page: "-3", min: "abc", brand: "ok,<script>" });
    expect(f).toEqual({ sort: "new", page: 1 });
  });
  it("round-trips with a stable order", () => {
    const f = parseCatalogFilters({ brand: "nike,adidas", sort: "price_asc" });
    expect(serializeCatalogFilters(f)).toBe("brand=adidas%2Cnike&sort=price_asc");
    expect(serializeCatalogFilters(parseCatalogFilters({}))).toBe("");
  });
});

describe("titipanSchema", () => {
  const id = "11111111-1111-4111-8111-111111111111";
  it("accepts items without prices", () => {
    expect(
      titipanSchema.safeParse({ items: [{ productId: id, size: "40", qty: 2 }] }).success,
    ).toBe(true);
  });
  it("rejects bad quantities and oversized carts", () => {
    expect(titipanSchema.safeParse({ items: [{ productId: id, qty: 0 }] }).success).toBe(false);
    expect(titipanSchema.safeParse({ items: [{ productId: id, qty: 11 }] }).success).toBe(false);
    expect(
      titipanSchema.safeParse({ items: Array(31).fill({ productId: id, qty: 1 }) }).success,
    ).toBe(false);
    expect(titipanSchema.safeParse({ items: [] }).success).toBe(false);
  });
});

describe("productInputSchema", () => {
  const valid = {
    slug: "nike-pegasus-black",
    brandId: "11111111-1111-4111-8111-111111111111",
    categoryId: "22222222-2222-4222-8222-222222222222",
    name: "Pegasus",
    storePrice: 1_000_000,
    sellingPrice: 750_000,
  };
  it("accepts a minimal product", () => {
    expect(productInputSchema.safeParse(valid).success).toBe(true);
  });
  it("mirrors the database promo rules", () => {
    const base = { ...valid, promoPrice: 600_000 };
    expect(productInputSchema.safeParse(base).success).toBe(false);
    expect(
      productInputSchema.safeParse({
        ...base,
        promoStartsAt: "2026-12-20T00:00:00+07:00",
        promoEndsAt: "2026-12-25T00:00:00+07:00",
      }).success,
    ).toBe(true);
    expect(
      productInputSchema.safeParse({
        ...base,
        promoPrice: 800_000,
        promoStartsAt: "2026-12-20T00:00:00Z",
        promoEndsAt: "2026-12-25T00:00:00Z",
      }).success,
    ).toBe(false);
  });
  it("rejects store sale price above store price and bad slugs", () => {
    expect(productInputSchema.safeParse({ ...valid, storeSalePrice: 2_000_000 }).success).toBe(
      false,
    );
    expect(productInputSchema.safeParse({ ...valid, slug: "Bad Slug" }).success).toBe(false);
  });
});

describe("taxonomy schemas", () => {
  it("accepts a brand and nulls empty optional text", () => {
    const r = brandInputSchema.parse({ name: " Nike ", slug: "nike", tenantNote: "" });
    expect(r.name).toBe("Nike");
    expect(r.tenantNote).toBeNull();
    expect(r.isFeatured).toBe(false);
  });
  it("rejects a slug with capitals or spaces", () => {
    expect(brandInputSchema.safeParse({ name: "X", slug: "Nike Air" }).success).toBe(false);
  });
  it("limits tag names to 40 characters and uses the database kinds", () => {
    expect(tagInputSchema.safeParse({ name: "a".repeat(41), slug: "a" }).success).toBe(false);
    expect(tagInputSchema.safeParse({ name: "Ok", slug: "ok", kind: "occasion" }).success).toBe(
      false,
    );
    expect(tagInputSchema.parse({ name: "Ok", slug: "ok" }).kind).toBe("style");
  });
  it("defaults a category parent to null", () => {
    expect(categoryInputSchema.parse({ name: "Tas", slug: "tas" }).parentId).toBeNull();
  });
});
