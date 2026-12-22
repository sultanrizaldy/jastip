import { describe, expect, it } from "vitest";
import { isProductSheet, pickProductSheet, rowsFromTable } from "./xlsx-rows";
import { mapSheetRows } from "./sheet-map";

const HEAD = [
  "BRAND",
  "CATEGORY",
  "PRODUCT",
  "VARIANT",
  "ORI STORE PRICE",
  "DISCOUNTED STORE PRICE",
  "FEE",
  "SELLING PRICE",
  "E-COMMERCE PRICE",
  "SELISIH",
  "LINK",
  "ID",
  "IMAGES",
  "STATUS",
];

describe("rowsFromTable", () => {
  it("lowercases headers and drops empty cells and empty rows", () => {
    const rows = rowsFromTable([
      HEAD,
      [
        "Adidas",
        "Shoes",
        "Campus 00s",
        "Green",
        1700000,
        510000,
        100000,
        610000,
        1800000,
        -1190000,
        null,
        "JMSMQBNSL353",
        "https://x/a.jpg",
        "tampil",
      ],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null],
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      brand: "Adidas",
      product: "Campus 00s",
      "ori store price": 1700000,
      id: "JMSMQBNSL353",
    });
    expect(rows[0]).not.toHaveProperty("link");
  });
  it("feeds the same mapper as the old API", () => {
    const rows = rowsFromTable([
      HEAD,
      [
        "Adidas",
        "Shoes",
        "Campus 00s",
        "Green",
        1700000,
        510000,
        100000,
        610000,
        1800000,
        -1190000,
        null,
        "JMSMQBNSL353",
        "https://lh3.googleusercontent.com/d/abc=w1200",
        "tampil",
      ],
    ]);
    const r = mapSheetRows(rows);
    expect(r.products).toHaveLength(1);
    expect(r.products[0]).toMatchObject({
      legacyId: "JMSMQBNSL353",
      sellingPrice: 610000,
      categorySlug: "sneakers",
    });
  });
});

describe("pickProductSheet", () => {
  const products = { sheet: "JPO PRODUCT", data: [HEAD] };
  const users = { sheet: "Pengguna", data: [["id", "username", "hash", "salt"]] };
  it("uses only the catalogue sheet and ignores the rest", () => {
    expect(pickProductSheet([users, products])).toBe(products);
    expect(isProductSheet(users.data)).toBe(false);
  });
  it("refuses when there is none or more than one", () => {
    expect(() => pickProductSheet([users])).toThrow(/Tidak ada sheet produk/);
    expect(() => pickProductSheet([products, { ...products, sheet: "Copy" }])).toThrow(
      /lebih dari satu|2 sheet/,
    );
  });
});
