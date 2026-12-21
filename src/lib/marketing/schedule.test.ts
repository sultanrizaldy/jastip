import { describe, expect, it } from "vitest";
import { bySortOrder, isLive, isSafeHref, scheduleStatus } from "./schedule";

const now = new Date("2026-12-20T05:00:00Z");
const m = (o: Partial<{ isActive: boolean; startsAt: string | null; endsAt: string | null }>) => ({
  isActive: true,
  startsAt: null,
  endsAt: null,
  ...o,
});

describe("scheduleStatus", () => {
  it("is draft when inactive, even if the window has passed", () => {
    expect(scheduleStatus(m({ isActive: false, endsAt: "2026-01-01T00:00:00Z" }), now)).toBe(
      "draft",
    );
  });
  it("is scheduled before start", () => {
    expect(scheduleStatus(m({ startsAt: "2026-12-20T05:00:01Z" }), now)).toBe("scheduled");
  });
  it("is live exactly at start and with no bounds", () => {
    expect(scheduleStatus(m({ startsAt: "2026-12-20T05:00:00Z" }), now)).toBe("live");
    expect(isLive(m({}), now)).toBe(true);
  });
  it("ends exactly at the end time", () => {
    expect(scheduleStatus(m({ endsAt: "2026-12-20T05:00:00Z" }), now)).toBe("ended");
    expect(scheduleStatus(m({ endsAt: "2026-12-20T05:00:01Z" }), now)).toBe("live");
  });
});

describe("bySortOrder", () => {
  it("sorts ascending, newest first on ties", () => {
    const rows = [
      { id: "a", sortOrder: 2, createdAt: "2026-01-01" },
      { id: "b", sortOrder: 1, createdAt: "2026-01-01" },
      { id: "c", sortOrder: 1, createdAt: "2026-02-01" },
    ];
    expect(rows.sort(bySortOrder).map((r) => r.id)).toEqual(["c", "b", "a"]);
  });
});

describe("isSafeHref", () => {
  it.each([
    "/katalog?sort=new",
    "/koleksi/last-call",
    "https://wa.me/6285121804117",
    "https://example.com/a",
  ])("accepts %s", (h) => expect(isSafeHref(h)).toBe(true));
  it.each([
    "javascript:alert(1)",
    "data:text/html,x",
    "http://example.com",
    "//evil.com",
    "/\\evil.com",
    "https://user:pw@example.com",
    "/a b",
    "",
    "katalog",
    "https://",
  ])("rejects %j", (h) => expect(isSafeHref(h)).toBe(false));
});
