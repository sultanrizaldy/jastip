import { expect, test } from "@playwright/test";

// WebView Instagram dan TikTok memakai mesin Chrome/Safari yang dipangkas: tanpa referrer, tanpa
// `navigator.share`, kadang tanpa clipboard. Ini mengemulasi user agent-nya dan memastikan alur beli
// tetap jalan. Uji di aplikasi sungguhan tetap perlu dilakukan manual (docs/TESTING.md bagian 8).
const AGENTS = {
  instagram:
    "Mozilla/5.0 (Linux; Android 13; Pixel 7 Build/TQ3A.230901.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36 Instagram 320.0.0.0.0 Android",
  tiktok:
    "Mozilla/5.0 (Linux; Android 13; Pixel 7 Build/TQ3A.230901.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36 musical_ly_2023 BytedanceWebview/d8a21c6",
};

for (const [name, userAgent] of Object.entries(AGENTS)) {
  test(`${name} in-app browser: catalog, product and Titipan still work without share or clipboard APIs`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      userAgent,
      viewport: { width: 375, height: 812 },
      isMobile: true,
    });
    await context.addInitScript(() => {
      // @ts-expect-error simulasi WebView tanpa API ini
      delete navigator.share;
      Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
      Object.defineProperty(document, "referrer", { value: "", configurable: true });
    });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("/katalog");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.goto("/produk/adidas-campus-00s");
    await page.getByRole("button", { name: "38", exact: true }).click();
    await page.getByRole("button", { name: "Add to Titipan" }).click();
    await page.getByRole("button", { name: /Titipan.*1 barang/ }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("link", { name: /Send to admin via WhatsApp/ })).toHaveAttribute(
      "href",
      /^https:\/\/wa\.me\//,
    );
    expect(errors).toEqual([]);
    await context.close();
  });
}
