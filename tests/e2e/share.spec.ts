import { expect, test } from "@playwright/test";

const SIZES = { story: [1080, 1920], feed: [1080, 1350], og: [1200, 630] } as const;

test.describe("share cards", () => {
  for (const [format, [w, h]] of Object.entries(SIZES)) {
    test(`${format} card is a ${w}x${h} PNG`, async ({ request }) => {
      const res = await request.get(`/api/og/product/adidas-campus-00s?format=${format}`);
      expect(res.status()).toBe(200);
      expect(res.headers()["content-type"]).toContain("image/png");
      const buf = await res.body();
      // PNG header, then IHDR width/height as big-endian 32-bit integers.
      expect(buf.subarray(1, 4).toString()).toBe("PNG");
      expect(buf.readUInt32BE(16)).toBe(w);
      expect(buf.readUInt32BE(20)).toBe(h);
    });
  }

  test("unknown or malformed slugs return 404", async ({ request }) => {
    expect((await request.get("/api/og/product/does-not-exist")).status()).toBe(404);
    expect((await request.get("/api/og/product/Bad_Slug")).status()).toBe(404);
  });

  test("product page exposes the link-preview card and download buttons", async ({ page }) => {
    await page.goto("/produk/adidas-campus-00s");
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      /\/api\/og\/product\/adidas-campus-00s\?format=og/,
    );
    await expect(page.getByRole("link", { name: /Story card/ })).toHaveAttribute(
      "href",
      /format=story/,
    );
    await expect(page.getByRole("link", { name: /Feed card/ })).toHaveAttribute("download", /feed/);
  });
});

test("sold-out product: card says Notify me and the product page offers WhatsApp, no stored number", async ({
  page,
}) => {
  await page.goto("/katalog");
  const notify = page.getByRole("link", { name: /Notify me soal/ }).first();
  await expect(notify).toBeVisible();
  await notify.click();
  await page.waitForURL(/\/produk\//);
  const cta = page.locator("#notify").getByRole("link", { name: "Notify me" });
  await expect(cta).toHaveAttribute("href", /^https:\/\/wa\.me\/\d+\?text=/);
  await expect(page.locator("#notify")).toContainText("tidak disimpan");
});
