import { describe, expect, it } from "vitest";
import { findFixtureOrder } from "../fixtures/orders";
import { toBuyerOrder } from "./map";

describe("toBuyerOrder", () => {
  it("hides everything private", () => {
    const o = findFixtureOrder("demomenunggubayarxxxxx".slice(0, 22))!;
    expect(o).toBeDefined();
    const b = toBuyerOrder({
      ...o,
      adminNote: "rahasia",
      buyerNote: "x",
      address: { recipient: "R", street: "Jl. Contoh 1", city: "Tangsel", postalCode: "15310" },
    });
    const json = JSON.stringify(b);
    expect(json).not.toContain("6281234567890");
    expect(json).not.toContain("rahasia");
    expect(json).not.toContain("Jl. Contoh");
    expect(json).not.toContain("customer");
    expect("events" in b).toBe(false);
    expect("address" in b).toBe(false);
  });
});
