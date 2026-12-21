import { describe, expect, it } from "vitest";
import { countdownParts, countdownShort } from "./countdown";

const now = Date.parse("2026-12-20T00:00:00Z");
describe("countdown", () => {
  it("splits remaining time", () => {
    const p = countdownParts("2026-12-22T03:04:05Z", now);
    expect(p).toEqual({ days: 2, hours: 3, minutes: 4, seconds: 5, done: false });
  });
  it("never goes negative", () => {
    expect(countdownParts("2026-12-19T00:00:00Z", now)).toEqual({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      done: true,
    });
  });
  it("short labels", () => {
    expect(countdownShort(countdownParts("2026-12-22T03:04:05Z", now))).toBe("2d 3h");
    expect(countdownShort(countdownParts("2026-12-20T02:14:30Z", now))).toBe("2h 14m");
    expect(countdownShort(countdownParts("2026-12-20T00:05:07Z", now))).toBe("5m 07s");
    expect(countdownShort(countdownParts("2026-12-19T00:00:00Z", now))).toBe("Tutup");
  });
});
