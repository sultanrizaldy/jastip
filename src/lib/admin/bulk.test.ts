import { describe, expect, it } from "vitest";
import { applyPriceOp, previewPriceOp } from "./bulk";

describe("applyPriceOp", () => {
  it("raises and lowers by percent, rounding to Rp1.000", () => {
    expect(applyPriceOp(610_000, { mode: "percent", direction: "up", amount: 10 })).toBe(671_000);
    expect(applyPriceOp(610_000, { mode: "percent", direction: "down", amount: 10 })).toBe(549_000);
  });
  it("adds and subtracts rupiah", () => {
    expect(applyPriceOp(610_000, { mode: "rupiah", direction: "up", amount: 25_000 })).toBe(
      635_000,
    );
    expect(applyPriceOp(610_000, { mode: "rupiah", direction: "down", amount: 25_000 })).toBe(
      585_000,
    );
  });
  it("never goes below zero", () => {
    expect(applyPriceOp(100_000, { mode: "rupiah", direction: "down", amount: 500_000 })).toBe(0);
  });
  it("can skip rounding", () => {
    expect(applyPriceOp(999, { mode: "percent", direction: "up", amount: 1, roundTo: 0 })).toBe(
      1009,
    );
  });
});

describe("previewPriceOp", () => {
  it("flags large swings and zero prices", () => {
    const rows = [
      { id: "a", name: "A", sellingPrice: 100_000 },
      { id: "b", name: "B", sellingPrice: 600_000 },
    ];
    const out = previewPriceOp(rows, { mode: "percent", direction: "down", amount: 60 });
    expect(out[0]).toMatchObject({ to: 40_000, changePct: -60, warn: true });
    expect(previewPriceOp(rows, { mode: "percent", direction: "up", amount: 5 })[1]?.warn).toBe(
      false,
    );
  });
});
