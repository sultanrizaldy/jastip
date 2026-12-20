import { describe, expect, it } from "vitest";
import { toCard } from "./products";

const row = {
  id: "11111111-1111-4111-8111-111111111111",
  slug: "nike-pegasus-black",
  name: "Pegasus",
  color: "Black",
  description: null,
  brand_id: "22222222-2222-4222-8222-222222222222",
  brand_name: "Nike",
  brand_slug: "nike",
  category_id: "33333333-3333-4333-8333-333333333333",
  category_name: "Sneakers",
  category_slug: "sneakers",
  store_price: 1_000_000,
  store_sale_price: 700_000,
  fee: 50_000,
  selling_price: 750_000,
  ecommerce_price: 2_200_000,
  ecommerce_url: null,
  ecommerce_checked_at: null,
  save_pct: 66,
  discount_pct: 30,
  promo_active: false,
  promo_price: null,
  promo_ends_at: null,
  effective_price: 750_000,
  status: "available" as const,
  published_at: "2026-12-19T00:00:00Z",
  is_new: true,
  badges_effective: ["new", "under_1_5jt"],
  is_featured: false,
  cover_path: "p/a.webp",
  cover_blur: null,
  cover_alt: null,
  image_count: 2,
  updated_at: "2026-12-19T00:00:00Z",
};

describe("toCard", () => {
  it("maps a view row to card data", () => {
    const c = toCard(row);
    expect(c.brand).toEqual({ id: row.brand_id, name: "Nike", slug: "nike" });
    expect(c.price).toMatchObject({
      selling: 750_000,
      effective: 750_000,
      savePct: 66,
      discountPct: 30,
    });
    expect(c.cover).toEqual({ path: "p/a.webp", blur: null, alt: null });
    expect(c.badges).toEqual(["new", "under_1_5jt"]);
  });
  it("has no cover when the product has no photo", () => {
    expect(toCard({ ...row, cover_path: null }).cover).toBeNull();
  });
});
