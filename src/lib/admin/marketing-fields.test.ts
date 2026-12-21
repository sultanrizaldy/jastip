import { describe, expect, it } from "vitest";
import { MODULE_KINDS, moduleSchema, toLocalInput, fromLocalInput } from "./marketing-fields";

const base = { isActive: false, startsAt: "", endsAt: "" };

describe("moduleSchema", () => {
  it("accepts a minimal announcement and turns blanks into null", () => {
    const r = moduleSchema("announcement").safeParse({
      ...base,
      text: "Contoh teks",
      style: "ink",
      linkLabel: "",
      linkHref: "",
      countdownTo: "",
      dismissible: true,
      placement: "site",
    });
    expect(r.success).toBe(true);
    if (r.success) expect((r.data as Record<string, unknown>).linkLabel).toBeNull();
  });

  it("requires the link label and href together", () => {
    const r = moduleSchema("announcement").safeParse({
      ...base,
      text: "x",
      style: "ink",
      linkLabel: "Lihat",
      linkHref: "",
      countdownTo: "",
      dismissible: true,
      placement: "site",
    });
    expect(r.success).toBe(false);
  });

  it("rejects unsafe links and a window that ends before it starts", () => {
    const hl = {
      ...base,
      label: "Sale",
      imagePath: "a.webp",
      href: "javascript:alert(1)",
      badgeText: "",
    };
    expect(moduleSchema("highlight").safeParse(hl).success).toBe(false);
    const ok = { ...hl, href: "/katalog" };
    expect(moduleSchema("highlight").safeParse(ok).success).toBe(true);
    const bad = {
      ...ok,
      startsAt: "2026-12-10T00:00:00.000Z",
      endsAt: "2026-12-09T00:00:00.000Z",
    };
    expect(moduleSchema("highlight").safeParse(bad).success).toBe(false);
  });

  it("hero: accent word must be in the headline and spotlight needs a product", () => {
    const hero = {
      ...base,
      template: "collage",
      eyebrow: "",
      headline: "Titip dari Outlet",
      accentWord: "Outlet",
      body: "",
      ctaLabel: "",
      ctaHref: "",
      tabLabel: "Sale",
      bg: "blush",
      productId: "",
      image1: "",
      image2: "",
      image3: "",
      handNote: "",
      stickerText: "",
      stickerBig: "",
    };
    expect(moduleSchema("hero").safeParse(hero).success).toBe(true);
    expect(moduleSchema("hero").safeParse({ ...hero, accentWord: "Mall" }).success).toBe(false);
    expect(moduleSchema("hero").safeParse({ ...hero, template: "spotlight" }).success).toBe(false);
  });

  it("every kind builds a schema", () => {
    for (const k of MODULE_KINDS) expect(() => moduleSchema(k)).not.toThrow();
  });
});

describe("Jakarta time helpers", () => {
  it("round-trips a local input value", () => {
    const iso = fromLocalInput("2026-12-24T09:30");
    expect(iso).toBe("2026-12-24T02:30:00.000Z");
    expect(toLocalInput(iso)).toBe("2026-12-24T09:30");
    expect(toLocalInput(null)).toBe("");
  });
});
