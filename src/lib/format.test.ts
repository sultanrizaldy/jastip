import { describe, expect, it } from "vitest";
import { formatRupiah, savingsPercent, slugify } from "./format";

describe("formatRupiah", () => {
  it("formats integer rupiah with dot separators", () => {
    expect(formatRupiah(610000)).toBe("Rp 610.000");
    expect(formatRupiah(0)).toBe("Rp 0");
  });
  it("rejects non-integer amounts", () => {
    expect(() => formatRupiah(1000.5)).toThrow(RangeError);
  });
});

describe("savingsPercent", () => {
  it("rounds down and never goes negative", () => {
    expect(savingsPercent(610000, 1800000)).toBe(66);
    expect(savingsPercent(500, 500)).toBe(0);
    expect(savingsPercent(600, 500)).toBe(0);
    expect(savingsPercent(10, 0)).toBe(0);
  });
});

describe("slugify", () => {
  it("builds a clean slug", () => {
    expect(slugify("  Nike Air Max 90 — Pink! ")).toBe("nike-air-max-90-pink");
  });
});
