import { describe, expect, it } from "vitest";
import { maskWhatsapp } from "./mask";
import { buildShoppingList } from "./shopping-list";

describe("maskWhatsapp", () => {
  it("keeps the first four and last four digits in local format", () => {
    expect(maskWhatsapp("6281234567890")).toBe("0812 •••• 7890");
    expect(maskWhatsapp("6285712342210")).toBe("0857 •••• 2210");
  });
  it("never reveals a short or odd number", () => {
    expect(maskWhatsapp("62812")).toBe("••••");
  });
});

describe("buildShoppingList", () => {
  const line = (
    brand: string,
    name: string,
    color: string | null,
    size: string | null,
    qty: number,
  ) => ({
    brand,
    name,
    color,
    size,
    qty,
  });
  it("groups by brand then model and merges sizes without duplicates", () => {
    const out = buildShoppingList([
      line("Adidas", "Campus 00s", "Green", "41", 2),
      line("Adidas", "Campus 00s", "Green", "40", 1),
      line("Adidas", "Campus 00s", "Green", "40", 1),
      line("Nike", "Dunk Low", "Panda", "38", 1),
      line("Adidas", "Superstar Messi", "Light Pink", "39", 2),
    ]);
    expect(out.map((g) => g.brand)).toEqual(["Adidas", "Nike"]);
    const adidas = out[0]!;
    expect(adidas.qty).toBe(6);
    expect(adidas.models[0]).toEqual({ label: "Campus 00s · Green", sizes: ["40", "41"], qty: 4 });
    expect(adidas.models[1]!.label).toBe("Superstar Messi · Light Pink");
  });
  it("sorts sizes numerically and handles items without size or color", () => {
    const out = buildShoppingList([
      line("Coach", "Tabby", null, null, 1),
      line("Adidas", "Samba", null, "9", 1),
      line("Adidas", "Samba", null, "10", 1),
    ]);
    expect(out[1]!.models[0]).toEqual({ label: "Tabby", sizes: [], qty: 1 });
    expect(out[0]!.models[0]!.sizes).toEqual(["9", "10"]);
  });
  it("ignores zero quantities and returns an empty list for no lines", () => {
    expect(buildShoppingList([])).toEqual([]);
    expect(buildShoppingList([line("A", "B", null, null, 0)])).toEqual([]);
  });
});
