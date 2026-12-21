import { describe, expect, it } from "vitest";
import { parseUtm, resolveSessionUtm } from "./client";

describe("parseUtm", () => {
  it("reads and lowercases valid values", () => {
    expect(parseUtm("?utm_source=Instagram&utm_medium=story&utm_campaign=last-call-dec")).toEqual({
      source: "instagram",
      medium: "story",
      campaign: "last-call-dec",
    });
  });
  it("drops values that break the naming rules", () => {
    expect(parseUtm("?utm_source=a b&utm_campaign=Last_Call&utm_content=x")).toEqual({
      content: "x",
    });
  });
});

describe("resolveSessionUtm", () => {
  const stored = { utm: { source: "tiktok" }, t: 1_000 };
  it("fresh UTM overrides the stored one", () => {
    expect(resolveSessionUtm({ source: "instagram" }, stored, 2_000).utm.source).toBe("instagram");
  });
  it("keeps the stored UTM inside 30 minutes of inactivity and refreshes the clock", () => {
    const r = resolveSessionUtm({}, stored, 1_000 + 29 * 60_000);
    expect(r.utm.source).toBe("tiktok");
    expect(r.t).toBe(1_000 + 29 * 60_000);
  });
  it("drops it after 30 minutes", () => {
    expect(resolveSessionUtm({}, stored, 1_000 + 31 * 60_000).utm).toEqual({});
  });
});
