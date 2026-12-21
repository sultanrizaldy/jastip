import { describe, expect, it } from "vitest";
import { matchScore, matchesQuery, normalizeQuery, similarity, splitMatch } from "./search";

describe("normalizeQuery", () => {
  it("lowercases, strips symbols and collapses spaces", () => {
    expect(normalizeQuery("  Adidas   Campus-00s!! ")).toBe("adidas campus 00s");
  });
  it("caps length at 60 characters", () => {
    expect(normalizeQuery("a".repeat(200))).toHaveLength(60);
  });
  it("returns empty for symbols only", () => {
    expect(normalizeQuery("???")).toBe("");
  });
});

describe("similarity", () => {
  it("is 1 for equal strings and 0 for unrelated ones", () => {
    expect(similarity("samba", "samba")).toBe(1);
    expect(similarity("samba", "xyz")).toBe(0);
  });
  it("scores a typo above the pg_trgm threshold", () => {
    expect(similarity("Samba JP", "sambaa")).toBeGreaterThanOrEqual(0.3);
  });
});

describe("matchesQuery", () => {
  const text = "Adidas Samba JP Off White";
  it("matches word prefixes in any order", () => {
    expect(matchesQuery(text, "adi")).toBe(true);
    expect(matchesQuery(text, "samba off")).toBe(true);
  });
  it("tolerates a typo against the product name", () => {
    expect(matchesQuery(text, "sambaa", "Samba JP")).toBe(true);
  });
  it("rejects unrelated queries and empty input", () => {
    expect(matchesQuery(text, "crocs", "Samba JP")).toBe(false);
    expect(matchesQuery(text, "  ")).toBe(false);
  });
});

describe("matchScore", () => {
  it("ranks a prefix hit above a typo hit", () => {
    expect(matchScore("Adidas Samba JP", "samba", "Samba JP")).toBeGreaterThan(
      matchScore("Adidas Italia 70s", "samba", "Italia 70s"),
    );
  });
});

describe("splitMatch", () => {
  it("splits around the first case-insensitive match", () => {
    expect(splitMatch("Adidas Campus", "adi")).toEqual(["", "Adi", "das Campus"]);
  });
  it("returns the full text when nothing matches", () => {
    expect(splitMatch("Puma Inhale", "zzz")).toEqual(["Puma Inhale", "", ""]);
  });
});
