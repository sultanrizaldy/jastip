import { describe, expect, it } from "vitest";
import {
  CSV_COLUMNS,
  parseCsv,
  planImport,
  recordsFromRows,
  toCsv,
  type ImportContext,
} from "./csv";

const ctx: ImportContext = {
  brands: [{ id: "b1", name: "Adidas" }],
  categories: [{ id: "c1", name: "Sneakers" }],
  bySlug: new Map([["adidas-campus-00s-green", "p1"]]),
  byLegacy: new Map([["L1", "p2"]]),
};
const head =
  "brand,category,name,store_price,selling_price,slug,legacy_id,store_sale_price,status,ecommerce_url\n";
const plan = (body: string) => planImport(recordsFromRows(parseCsv(head + body)).records, ctx);

describe("parseCsv", () => {
  it("handles quotes, commas, newlines in cells, CRLF and BOM", () => {
    const rows = parseCsv('\uFEFFa,b\r\n"x, y","line1\nline2"\r\n"say ""hi""",z\r\n');
    expect(rows).toEqual([
      ["a", "b"],
      ["x, y", "line1\nline2"],
      ['say "hi"', "z"],
    ]);
  });
  it("skips blank lines", () => {
    expect(parseCsv("a\n\n\nb\n")).toEqual([["a"], ["b"]]);
  });
});

describe("toCsv", () => {
  it("round-trips and neutralizes spreadsheet formulas", () => {
    const csv = toCsv([{ name: '=HYPERLINK("x")', brand: "Adidas, Inc" }]);
    const rows = parseCsv(csv);
    expect(rows[0]).toEqual([...CSV_COLUMNS]);
    const rec = recordsFromRows(rows).records[0]!;
    expect(rec.name?.startsWith("'=")).toBe(true);
    expect(rec.brand).toBe("Adidas, Inc");
  });
});

describe("recordsFromRows", () => {
  it("reports unknown and missing columns", () => {
    const r = recordsFromRows(parseCsv("brand,name,oops\nx,y,z"));
    expect(r.unknownColumns).toEqual(["oops"]);
    expect(r.missingRequired).toEqual(
      expect.arrayContaining(["category", "store_price", "selling_price"]),
    );
  });
});

describe("planImport (dry run)", () => {
  it("creates new products and updates matches by slug or legacy_id", () => {
    const p = plan(
      "Adidas,Sneakers,Samba,1800000,1400000,,,,available,\n" +
        "Adidas,Sneakers,Campus,1700000,610000,adidas-campus-00s-green,,510000,,\n" +
        "Adidas,Sneakers,Old,900000,700000,,L1,,draft,\n",
    );
    expect(p.errors).toEqual([]);
    expect([p.creates, p.updates]).toEqual([1, 2]);
    expect(p.rows.map((r) => r.existingId)).toEqual([null, "p1", "p2"]);
  });
  it("reports each bad row with its file line and never throws", () => {
    const p = plan(
      "Nike,Sneakers,X,1,1,,,,,\n" +
        "Adidas,Shoes,X,1,1,,,,,\n" +
        "Adidas,Sneakers,X,1.5,1,,,,,\n" +
        "Adidas,Sneakers,X,100,50,,,200,,\n" +
        "Adidas,Sneakers,X,100,50,,,,live,\n" +
        "Adidas,Sneakers,X,100,50,,,,,ftp://x\n" +
        "Adidas,Sneakers,,100,50,,,,,\n",
    );
    expect(p.rows).toEqual([]);
    expect(p.errors.map((e) => e.line)).toEqual([2, 3, 4, 5, 6, 7, 8]);
  });
  it("rejects duplicates within the file and oversize files", () => {
    const dup = plan("Adidas,Sneakers,Same,1,1,,,,,\nAdidas,Sneakers,Same,1,1,,,,,\n");
    expect(dup.creates).toBe(1);
    expect(dup.errors[0]?.line).toBe(3);
    const big = planImport(
      Array.from({ length: 2001 }, () => ({})),
      ctx,
    );
    expect(big.errors[0]?.message).toContain("Maksimal");
  });
});
