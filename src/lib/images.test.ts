import { afterEach, describe, expect, it, vi } from "vitest";
import { productAlt, storageUrl } from "./images";

afterEach(() => vi.unstubAllEnvs());

describe("storageUrl", () => {
  it("builds a public object URL", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abc.supabase.co/");
    expect(storageUrl("p1/a.webp")).toBe(
      "https://abc.supabase.co/storage/v1/object/public/product-images/p1/a.webp",
    );
    expect(storageUrl("/hero.webp", "marketing-assets")).toBe(
      "https://abc.supabase.co/storage/v1/object/public/marketing-assets/hero.webp",
    );
  });
});

describe("storageUrl with a public storage domain", () => {
  it("uses NEXT_PUBLIC_STORAGE_BASE_URL and keeps the logical bucket as the first segment", () => {
    vi.stubEnv("NEXT_PUBLIC_STORAGE_BASE_URL", "https://img.example.com/");
    expect(storageUrl("p1/a.webp")).toBe("https://img.example.com/product-images/p1/a.webp");
    expect(storageUrl("hero.webp", "marketing-assets")).toBe(
      "https://img.example.com/marketing-assets/hero.webp",
    );
  });
});

describe("productAlt", () => {
  it("prefers written alt, else brand + name + color", () => {
    expect(productAlt({ brand: "Nike", name: "Pegasus", color: "Black" })).toBe(
      "Nike Pegasus Black",
    );
    expect(productAlt({ brand: "Nike", name: "Pegasus" }, "  Sepatu lari hitam ")).toBe(
      "Sepatu lari hitam",
    );
  });
});
