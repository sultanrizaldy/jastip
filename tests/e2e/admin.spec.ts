import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const noOverflow = (page: import("@playwright/test").Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test("login shows a neutral confirmation and is a11y clean", async ({ page }) => {
  await page.goto("/admin/masuk");
  await expect(page.getByRole("heading", { name: /Masuk/ })).toBeVisible();
  await page.getByLabel("Email").fill("tidak-valid");
  await page.getByRole("button", { name: "Kirim tautan masuk" }).click();
  await expect(page.getByText("Tulis email yang valid.")).toBeVisible();
  await page.getByLabel("Email").fill("siapa@contoh.com");
  await page.getByRole("button", { name: "Kirim tautan masuk" }).click();
  await expect(page.getByRole("status")).toContainText("Kalau emailnya terdaftar");
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

for (const path of ["/admin", "/admin/produk", "/admin/produk?status=draft"]) {
  test(`${path} is a11y clean without horizontal overflow`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await noOverflow(page)).toBe(true);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });
}

test("product list filters by status and search", async ({ page }) => {
  await page.goto("/admin/produk?status=draft");
  await expect(page.getByText(/^\d+ produk$/)).toContainText("2 produk");
  await page.goto("/admin/produk?q=campus");
  await expect(page.getByText(/untuk “campus”/)).toBeVisible();
});

test("admin pages are noindex", async ({ request }) => {
  const res = await request.get("/admin/produk");
  expect(res.headers()["x-robots-tag"]).toContain("noindex");
});
