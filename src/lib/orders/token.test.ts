import { describe, expect, it } from "vitest";
import { isPublicToken, newPublicToken } from "./token";

describe("public token", () => {
  it("is 22 url-safe characters and unique", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 500; i++) {
      const t = newPublicToken();
      expect(isPublicToken(t)).toBe(true);
      seen.add(t);
    }
    expect(seen.size).toBe(500);
  });
  it("rejects look-alikes", () => {
    expect(isPublicToken("short")).toBe(false);
    expect(isPublicToken("a".repeat(21) + "/")).toBe(false);
  });
});
