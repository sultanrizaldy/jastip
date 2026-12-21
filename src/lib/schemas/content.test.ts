import { describe, expect, it } from "vitest";
import { faqInputSchema, pageInputSchema, settingsInputSchema } from "./content";

const settings = {
  storeName: "Jastip Premium",
  address: "",
  mapsUrl: "",
  hours: "",
  whatsappNumber: "6285121804117",
  channelUrl: "",
  greeting: "Halo",
  instagram: "@handle.kamu",
  tiktok: "",
  isPlaceholder: true,
};

describe("settingsInputSchema", () => {
  it("normalises blanks and strips @ from handles", () => {
    const r = settingsInputSchema.parse(settings);
    expect(r.address).toBeNull();
    expect(r.instagram).toBe("handle.kamu");
    expect(r.tiktok).toBeNull();
  });
  it("rejects a malformed WhatsApp number and unsafe links", () => {
    expect(settingsInputSchema.safeParse({ ...settings, whatsappNumber: "+62 812" }).success).toBe(
      false,
    );
    expect(settingsInputSchema.safeParse({ ...settings, channelUrl: "http://x.id" }).success).toBe(
      false,
    );
  });
});

describe("faqInputSchema", () => {
  it("requires question and answer", () => {
    const base = { question: "Q", answer: "A", group: "order", sortOrder: "3", isActive: true };
    expect(faqInputSchema.parse(base).sortOrder).toBe(3);
    expect(faqInputSchema.safeParse({ ...base, answer: " " }).success).toBe(false);
  });
});

describe("pageInputSchema", () => {
  const page = {
    slug: "tentang",
    title: "Tentang",
    bodyMd: "isi",
    isPublished: true,
    seoTitle: "",
    seoDescription: "",
    legalReviewed: false,
  };
  it("publishes ordinary pages without a review", () => {
    expect(pageInputSchema.safeParse(page).success).toBe(true);
  });
  it("locks legal pages until the owner confirms the review", () => {
    expect(pageInputSchema.safeParse({ ...page, slug: "privasi" }).success).toBe(false);
    expect(
      pageInputSchema.safeParse({ ...page, slug: "privasi", legalReviewed: true }).success,
    ).toBe(true);
    expect(pageInputSchema.safeParse({ ...page, slug: "syarat", isPublished: false }).success).toBe(
      true,
    );
  });
  it("rejects reserved slugs and empty published bodies", () => {
    expect(pageInputSchema.safeParse({ ...page, slug: "katalog" }).success).toBe(false);
    expect(pageInputSchema.safeParse({ ...page, bodyMd: " " }).success).toBe(false);
  });
});
