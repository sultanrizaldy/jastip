import { beforeEach, describe, expect, it } from "vitest";
import { useFavorit } from "./favorit";
import { lineKey, selectCount, useTitipan } from "./titipan";

const base = {
  productId: "p1",
  slug: "a",
  brand: "Nike",
  name: "Dunk",
  color: null,
  hintPrice: 100_000,
  coverPath: null,
};

beforeEach(() => {
  localStorage.clear();
  useTitipan.setState({ lines: [] });
  useFavorit.setState({ ids: [] });
});

describe("titipan store", () => {
  it("merges the same product and size", () => {
    expect(useTitipan.getState().add({ ...base, size: "40" })).toBe("added");
    expect(useTitipan.getState().add({ ...base, size: "40" })).toBe("merged");
    expect(useTitipan.getState().lines).toHaveLength(1);
    expect(selectCount(useTitipan.getState())).toBe(2);
  });
  it("keeps different sizes as separate lines", () => {
    useTitipan.getState().add({ ...base, size: "40" });
    useTitipan.getState().add({ ...base, size: "41" });
    expect(useTitipan.getState().lines).toHaveLength(2);
  });
  it("clamps quantity between 1 and 10", () => {
    useTitipan.getState().add({ ...base, size: null });
    const key = lineKey("p1", null);
    useTitipan.getState().setQty(key, 99);
    expect(useTitipan.getState().lines[0]?.qty).toBe(10);
    useTitipan.getState().setQty(key, 0);
    expect(useTitipan.getState().lines[0]?.qty).toBe(1);
  });
  it("refuses more than 30 lines", () => {
    for (let i = 0; i < 30; i += 1)
      useTitipan.getState().add({ ...base, productId: `p${i}`, size: null });
    expect(useTitipan.getState().add({ ...base, productId: "extra", size: null })).toBe("full");
  });
  it("merges lines when a size change collides", () => {
    useTitipan.getState().add({ ...base, size: "40", qty: 2 });
    useTitipan.getState().add({ ...base, size: "41", qty: 3 });
    useTitipan.getState().setSize(lineKey("p1", "41"), "40");
    const lines = useTitipan.getState().lines;
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ size: "40", qty: 5 });
  });
  it("removes lines", () => {
    useTitipan.getState().add({ ...base, size: null });
    useTitipan.getState().remove(lineKey("p1", null));
    expect(useTitipan.getState().lines).toHaveLength(0);
  });
});

describe("favorit store", () => {
  it("toggles and reports the new state", () => {
    expect(useFavorit.getState().toggle("a")).toBe(true);
    expect(useFavorit.getState().has("a")).toBe(true);
    expect(useFavorit.getState().toggle("a")).toBe(false);
    expect(useFavorit.getState().ids).toEqual([]);
  });
  it("puts the newest first", () => {
    useFavorit.getState().toggle("a");
    useFavorit.getState().toggle("b");
    expect(useFavorit.getState().ids).toEqual(["b", "a"]);
  });
});
