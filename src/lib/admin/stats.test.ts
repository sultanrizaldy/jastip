import { describe, expect, it } from "vitest";
import { moduleClicks, scoreOf, summarize, type StatRow } from "./stats";

const row = (over: Partial<StatRow>): StatRow => ({
  day: "2026-12-20",
  type: "wa_click",
  source: "instagram",
  medium: "story",
  campaign: "",
  productId: null,
  count: 1,
  uniqueSessions: 1,
  ...over,
});
const TODAY = "2026-12-21";

describe("summarize", () => {
  it("separates the 7 and 30 day windows", () => {
    const s = summarize(
      [
        row({ day: "2026-12-21", count: 2 }),
        row({ day: "2026-12-15", count: 3 }), // 6 hari lalu: masih 7 hari
        row({ day: "2026-12-14", count: 4 }), // 7 hari lalu: hanya 30 hari
        row({ day: "2026-11-22", count: 5 }), // 29 hari lalu
        row({ day: "2026-11-21", count: 9 }), // 30 hari lalu: di luar
      ],
      TODAY,
    );
    expect(s.wa7).toBe(5);
    expect(s.wa30).toBe(14);
  });

  it("computes the WhatsApp rate from page-view sessions and is null without sessions", () => {
    expect(summarize([row({ count: 5 })], TODAY).waRate30).toBeNull();
    const s = summarize(
      [row({ count: 5 }), row({ type: "page_view", count: 90, uniqueSessions: 50 })],
      TODAY,
    );
    expect(s.sessions30).toBe(50);
    expect(s.waRate30).toBeCloseTo(0.1);
  });

  it("groups WhatsApp clicks by channel and sorts by volume", () => {
    const s = summarize(
      [
        row({ source: "tiktok", medium: "bio", count: 2 }),
        row({ source: "instagram", medium: "story", count: 7 }),
        row({ source: "instagram", medium: "story", day: "2026-12-01", count: 1 }),
      ],
      TODAY,
    );
    expect(s.channels.map((c) => [c.source, c.medium, c.wa7, c.wa30])).toEqual([
      ["instagram", "story", 7, 8],
      ["tiktok", "bio", 2, 2],
    ]);
  });

  it("ranks products by views + 5 x WhatsApp clicks", () => {
    const s = summarize(
      [
        row({ type: "product_view", productId: "a", count: 30 }),
        row({ type: "product_view", productId: "b", count: 5 }),
        row({ type: "wa_click", productId: "b", count: 6 }),
      ],
      TODAY,
    );
    expect(s.popular30.map((p) => [p.productId, p.score])).toEqual([
      ["b", scoreOf(5, 6)],
      ["a", 30],
    ]);
  });

  it("totals campaigns and ignores rows without one", () => {
    const s = summarize(
      [
        row({ campaign: "last-call", count: 3 }),
        row({ campaign: "last-call", type: "page_view", count: 40 }),
        row({ campaign: "", count: 99 }),
      ],
      TODAY,
    );
    expect(s.campaigns).toEqual([{ campaign: "last-call", waClicks: 3, views: 40 }]);
  });
});

describe("moduleClicks", () => {
  it("counts banner and bio clicks per module id", () => {
    const r = moduleClicks([
      { type: "banner_click", meta: { module: "hero", id: "h1" } },
      { type: "banner_click", meta: { module: "hero", id: "h1" } },
      { type: "bio_click", meta: { link_id: "b1" } },
      { type: "banner_click", meta: {} },
    ]);
    expect(r).toEqual([
      { module: "hero", id: "h1", clicks: 2 },
      { module: "bio", id: "b1", clicks: 1 },
    ]);
  });
});
