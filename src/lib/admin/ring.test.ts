import { describe, expect, it } from "vitest";
import { RING_MIN, boxFromDrag, clampBox, perMilleToPercent, pointToPerMille } from "./ring";

describe("ring box", () => {
  it("builds a box from a drag in any direction", () => {
    expect(boxFromDrag({ x: 600, y: 700 }, { x: 200, y: 300 })).toEqual({
      x: 200,
      y: 300,
      w: 400,
      h: 400,
    });
  });
  it("enforces the minimum size and keeps the box inside the photo", () => {
    expect(clampBox({ x: 990, y: 995, w: 5, h: 5 })).toEqual({
      x: 1000 - RING_MIN,
      y: 1000 - RING_MIN,
      w: RING_MIN,
      h: RING_MIN,
    });
    expect(clampBox({ x: -50, y: -9, w: 2000, h: 2000 })).toEqual({ x: 0, y: 0, w: 1000, h: 1000 });
  });
  it("converts pointer positions and clamps outside points", () => {
    const rect = { left: 100, top: 50, width: 200, height: 250 };
    expect(pointToPerMille({ clientX: 200, clientY: 175 }, rect)).toEqual({ x: 500, y: 500 });
    expect(pointToPerMille({ clientX: 0, clientY: 999 }, rect)).toEqual({ x: 0, y: 1000 });
  });
  it("converts per mille to percent", () => {
    expect(perMilleToPercent({ x: 200, y: 300, w: 500, h: 280 })).toEqual({
      x: 20,
      y: 30,
      w: 50,
      h: 28,
    });
  });
});
