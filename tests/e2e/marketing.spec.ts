import { expect, test } from "@playwright/test";

test.describe("home marketing modules", () => {
  test("announcement bar rotates, shows a countdown and can be dismissed", async ({ page }) => {
    await page.goto("/");
    const bar = page.getByRole("complementary", { name: "Pengumuman" });
    await expect(bar).toContainText("batch berikutnya");
    await expect(bar).toContainText("1 / 2");
    await expect(bar.getByText(/\dd \d+h|\dh \d+m|\dm \d+s/)).toBeVisible();
    await bar.getByRole("button", { name: "Tutup pengumuman" }).click();
    await expect(bar).toContainText("tanya admin");
    await bar.getByRole("button", { name: "Tutup pengumuman" }).click();
    await expect(bar).toBeHidden();
    // Dismissal sticks across visits.
    await page.reload();
    await expect(page.getByRole("complementary", { name: "Pengumuman" })).toBeHidden();
  });

  test("hero carousel: tabs, arrows and only the active slide is exposed", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("group", { name: /dari 3/, includeHidden: true })).toHaveCount(3);
    // Inactive slides are inert and hidden from assistive tech: only one is exposed.
    await expect(page.getByRole("group", { name: /dari 3/ })).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 2, name: /Titip dari/ })).toBeVisible();
    await page.getByRole("button", { name: "Slide berikutnya" }).click();
    await expect(page.getByRole("heading", { level: 2, name: /Satu pasang/ })).toBeVisible();
    await page.getByRole("button", { name: /03 · Info/ }).click();
    await expect(page.getByRole("heading", { level: 2, name: /Batch berikutnya/ })).toBeVisible();
    await page.getByRole("button", { name: "Slide berikutnya" }).click();
    await expect(page.getByRole("heading", { level: 2, name: /Titip dari/ })).toBeVisible();
  });

  test("hero stops auto-advancing after the user moves it", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Slide berikutnya" }).click();
    await page.mouse.move(5, 500);
    await page.waitForTimeout(6800);
    await expect(page.getByRole("heading", { level: 2, name: /Satu pasang/ })).toBeVisible();
  });

  test("promo banners sit in their slots and the countdown ticks", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Batch ditutup sebentar lagi")).toBeVisible();
    await expect(page.getByText(/Contoh: gratis fee/)).toBeVisible();
    const sec = page
      .locator("section", { hasText: "Batch ditutup sebentar lagi" })
      .getByText(/^\d\d$/)
      .last();
    const before = await sec.textContent();
    await page.waitForTimeout(1500);
    expect(await sec.textContent()).not.toBe(before);
  });

  test("highlight ring turns grey once visited", async ({ page }) => {
    await page.goto("/");
    const link = page.locator('nav[aria-label="Pintasan"] a[href="/katalog?sort=save"]');
    const ring = link.locator("span").first();
    await expect(ring).toHaveClass(/border-rasp/);
    await expect(link).toContainText(", baru");
    await link.click();
    await page.waitForURL(/\/katalog/);
    await page.goBack();
    await expect(ring).toHaveClass(/border-line-strong/);
    await expect(link).not.toContainText(", baru");
  });

  test("reduced motion: no auto-advance and no rotation", async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto("/");
    await page.waitForTimeout(6800);
    await expect(page.getByRole("heading", { level: 2, name: /Titip dari/ })).toBeVisible();
    await expect(page.getByRole("complementary", { name: "Pengumuman" })).toContainText("1 / 2");
    await ctx.close();
  });
});
