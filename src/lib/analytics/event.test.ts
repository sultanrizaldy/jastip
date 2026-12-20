import { describe, expect, it } from "vitest";
import {
  RateLimiter,
  cleanMeta,
  dayWib,
  deriveSource,
  deviceFromUa,
  eventInputSchema,
  isBot,
  referrerHost,
  sanitizePath,
  sessionHash,
} from "./event";

describe("eventInputSchema", () => {
  it("accepts a valid event", () => {
    expect(
      eventInputSchema.safeParse({ type: "wa_click", path: "/produk/x", meta: { kind: "titipan" } })
        .success,
    ).toBe(true);
  });
  it("never accepts order_submit from the client", () => {
    expect(eventInputSchema.safeParse({ type: "order_submit", path: "/" }).success).toBe(false);
  });
  it("rejects non-slug UTM values and non-uuid product ids", () => {
    expect(
      eventInputSchema.safeParse({ type: "page_view", path: "/", source: "Has Space" }).success,
    ).toBe(false);
    expect(
      eventInputSchema.safeParse({ type: "product_view", path: "/", productId: "abc" }).success,
    ).toBe(false);
  });
});

describe("sanitizePath", () => {
  it("drops query and fragment", () => {
    expect(sanitizePath("/katalog?q=085121804117&x=1#top")).toBe("/katalog");
  });
  it.each(["//evil.com", "https://x.com", "no-slash", "/a\\b", "/" + "a".repeat(250)])(
    "rejects %s",
    (p) => {
      expect(sanitizePath(p)).toBeNull();
    },
  );
});

describe("cleanMeta", () => {
  it("keeps only allowed keys, so free text such as a search query cannot be stored", () => {
    expect(cleanMeta({ kind: "titipan", q: "nomor 0812", q_len: 4, email: "a@b.c" })).toEqual({
      kind: "titipan",
      q_len: 4,
    });
  });
});

describe("source derivation", () => {
  it.each([
    [null, "direct"],
    ["l.instagram.com", "instagram"],
    ["www.tiktok.com", "tiktok"],
    ["www.google.co.id", "google"],
    ["wa.me", "whatsapp"],
    ["example.org", "other"],
  ])("%s -> %s", (host, source) => expect(deriveSource(host)).toBe(source));
  it("keeps only the referrer host", () => {
    expect(referrerHost("https://l.instagram.com/?u=secret#x")).toBe("l.instagram.com");
    expect(referrerHost("not a url")).toBeNull();
  });
});

describe("device and bots", () => {
  it("classifies devices", () => {
    expect(deviceFromUa("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Mobile")).toBe("mobile");
    expect(deviceFromUa("Mozilla/5.0 (iPad; CPU OS 17_0)")).toBe("tablet");
    expect(deviceFromUa("Mozilla/5.0 (Windows NT 10.0) Chrome/120")).toBe("desktop");
  });
  it("flags bots and empty user agents", () => {
    expect(isBot("Googlebot/2.1")).toBe(true);
    expect(isBot("")).toBe(true);
    expect(isBot("Mozilla/5.0 (iPhone) Mobile Safari")).toBe(false);
  });
});

describe("sessionHash", () => {
  it("is stable within a day and changes across days, IPs and secrets", () => {
    const a = sessionHash("1.2.3.4", "ua", "2026-12-20", "s");
    expect(sessionHash("1.2.3.4", "ua", "2026-12-20", "s")).toBe(a);
    expect(sessionHash("1.2.3.4", "ua", "2026-12-21", "s")).not.toBe(a);
    expect(sessionHash("1.2.3.5", "ua", "2026-12-20", "s")).not.toBe(a);
    expect(sessionHash("1.2.3.4", "ua", "2026-12-20", "t")).not.toBe(a);
  });
  it("does not contain the IP or user agent", () => {
    const h = sessionHash("203.0.113.9", "SecretAgent", "2026-12-20", "s");
    expect(h).toMatch(/^[0-9a-f]{32}$/);
    expect(h).not.toContain("203");
  });
});

describe("dayWib", () => {
  it("rolls over at midnight WIB, not UTC", () => {
    expect(dayWib(new Date("2026-12-20T16:59:00Z"))).toBe("2026-12-20");
    expect(dayWib(new Date("2026-12-20T17:00:00Z"))).toBe("2026-12-21");
  });
});

describe("RateLimiter", () => {
  it("blocks over the limit and recovers after the window", () => {
    const r = new RateLimiter(2, 1000);
    expect(r.allow("a", 0)).toBe(true);
    expect(r.allow("a", 10)).toBe(true);
    expect(r.allow("a", 20)).toBe(false);
    expect(r.allow("b", 20)).toBe(true);
    expect(r.allow("a", 1500)).toBe(true);
  });
});
