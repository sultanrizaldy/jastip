import { describe, expect, it } from "vitest";
import {
  WA_URL_MAX_CHARS,
  buildTitipanLink,
  buildTitipanMessage,
  buildWaUrl,
  normalizeWaNumber,
} from "./whatsapp";

const lines = [
  { brand: "Adidas", name: "Campus 00s", color: "Green", size: "40", qty: 1, unitPrice: 610_000 },
  {
    brand: "Adidas",
    name: "Superstar Messi",
    color: "Light Pink",
    size: "38",
    qty: 1,
    unitPrice: 950_000,
  },
];

describe("buildTitipanMessage", () => {
  it("follows the documented format", () => {
    expect(buildTitipanMessage({ greeting: "Halo Jastip Premium, aku mau titip", lines })).toBe(
      [
        "Halo Jastip Premium, aku mau titip:",
        "1. Adidas Campus 00s (Green) · size 40 · 1x · Rp610.000",
        "2. Adidas Superstar Messi (Light Pink) · size 38 · 1x · Rp950.000",
        "Estimasi total: Rp1.560.000",
        "Tolong dicek stoknya ya.",
      ].join("\n"),
    );
  });
  it("adds source and note, and omits size when unknown", () => {
    const text = buildTitipanMessage({
      greeting: "Halo:",
      lines: [{ brand: "Nike", name: "Dunk", qty: 2, unitPrice: 100_000 }],
      source: "tiktok / bio",
      note: "  warna bebas ",
    });
    expect(text).toContain("1. Nike Dunk · 2x · Rp200.000");
    expect(text).toContain("Catatan: warna bebas");
    expect(text.endsWith("Source: tiktok / bio")).toBe(true);
  });
});

describe("buildTitipanLink", () => {
  it("keeps the full message when it fits", () => {
    const link = buildTitipanLink("6285121804117", { greeting: "Halo", lines });
    expect(link.shortened).toBe(false);
    expect(link.url.startsWith("https://wa.me/6285121804117?text=")).toBe(true);
  });
  it("shortens very long Titipan and keeps the full text for copying", () => {
    const many = Array.from({ length: 30 }, (_, i) => ({
      brand: "Adidas",
      name: `Superstar Messi Edition ${i}`,
      color: "Light Pink Metallic",
      size: "38",
      qty: 1,
      unitPrice: 950_000,
    }));
    const link = buildTitipanLink("6285121804117", { greeting: "Halo", lines: many });
    expect(link.shortened).toBe(true);
    expect(link.url.length).toBeLessThanOrEqual(WA_URL_MAX_CHARS);
    expect(link.fullText).toContain("Superstar Messi Edition 29");
  });
});

describe("normalizeWaNumber", () => {
  it("normalizes Indonesian formats to 62", () => {
    expect(normalizeWaNumber("0812-3456-7890")).toBe("6281234567890");
    expect(normalizeWaNumber("+62 812 3456 7890")).toBe("6281234567890");
    expect(normalizeWaNumber("81234567890")).toBe("6281234567890");
    expect(normalizeWaNumber("abc")).toBeNull();
    expect(normalizeWaNumber("0812")).toBeNull();
  });
});

describe("buildWaUrl", () => {
  it("encodes the text", () => {
    expect(buildWaUrl("62", "a b&c")).toBe("https://wa.me/62?text=a%20b%26c");
  });
});

describe("order message (F3)", () => {
  it("adds the order number, promo and status link", () => {
    const text = buildTitipanMessage({
      greeting: "Halo Jastip Premium, aku mau titip",
      lines: [
        {
          brand: "Adidas",
          name: "Campus 00s",
          color: "Green",
          size: "40",
          qty: 2,
          unitPrice: 610_000,
        },
      ],
      orderNumber: "JP-261220-014",
      promo: { code: "TAHUNBARU", discount: 100_000 },
      statusUrl: "https://example.test/pesanan/abc",
    });
    expect(text.split("\n")[0]).toBe("Halo Jastip Premium, aku mau titip (order JP-261220-014):");
    expect(text).toContain("Kode TAHUNBARU: -Rp100.000");
    expect(text).toContain("Status: https://example.test/pesanan/abc");
    expect(text).toMatch(/Estimasi total: Rp1.120.000/);
  });
});
