import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const noOverflow = (page: import("@playwright/test").Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

for (const path of [
  "/brand/adidas",
  "/koleksi/sale-akhir-tahun",
  "/koleksi/pilihan-minggu-ini",
  "/tersimpan",
]) {
  test(`${path} has no a11y violations or horizontal overflow`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    expect(await noOverflow(page)).toBe(true);
    const results = await new AxeBuilder({ page }).exclude(".font-hand").analyze();
    expect(results.violations).toEqual([]);
  });
}

test("brand page lists only that brand and category chips narrow it", async ({ page }) => {
  await page.goto("/brand/adidas");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Adidas");
  const all = await page.locator("main a[href^='/produk/']").count();
  expect(all).toBeGreaterThan(0);
  await page
    .getByRole("navigation", { name: "Kategori" })
    .getByRole("link", { name: "Slippers" })
    .click();
  await expect(page).toHaveURL(/category=slippers/);
  await expect(
    page.getByRole("navigation", { name: "Kategori" }).getByRole("link", { name: "Slippers" }),
  ).toHaveAttribute("aria-current", "true");
});

test("unknown brand and collection return 404", async ({ page }) => {
  expect((await page.goto("/brand/tidak-ada"))?.status()).toBe(404);
  expect((await page.goto("/koleksi/tidak-ada"))?.status()).toBe(404);
});

test("collection shows countdown, savings sticker and other collections", async ({ page }) => {
  await page.goto("/koleksi/sale-akhir-tahun");
  await expect(page.getByText(/^Up to \d+% off$/)).toBeVisible();
  await expect(page.getByText("Koleksi berakhir dalam")).toBeVisible();
  await expect(page.getByRole("link", { name: /Pilihan minggu ini/ })).toBeVisible();
});

test("size filter lives in the URL and shows an active chip", async ({ page }) => {
  await page.goto("/katalog");
  const wide = (page.viewportSize()?.width ?? 0) >= 1024;
  if (wide) {
    await page
      .getByRole("complementary", { name: "Filter" })
      .getByRole("button", { name: "38" })
      .click();
  } else {
    await page.getByRole("button", { name: /^Filter/ }).click();
    await page.getByRole("dialog", { name: "Filter" }).getByRole("button", { name: "38" }).click();
  }
  await expect(page).toHaveURL(/size=38/);
  await expect(page.getByRole("link", { name: "Hapus filter Size 38" })).toBeVisible();
});

test("saved list: empty state, save a product, see it, remove it", async ({ page }) => {
  await page.goto("/tersimpan");
  await expect(page.getByText("Belum ada yang")).toBeVisible();

  await page.goto("/katalog");
  await page
    .getByRole("button", { name: /^Save / })
    .first()
    .click();
  await page.getByRole("link", { name: "Tersimpan" }).click();
  await expect(page).toHaveURL(/\/tersimpan$/);
  await expect(page.getByText(/1 barang disimpan/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^Tambah \d+ tersedia ke Titipan$/ }),
  ).toBeVisible();

  await page
    .getByRole("button", { name: /^Hapus .* dari Saved$/ })
    .first()
    .click();
  await expect(page.getByText("Belum ada yang")).toBeVisible();
});

test("recently viewed rail appears after opening a product and can be cleared", async ({
  page,
}) => {
  await page.goto("/produk/adidas-campus-00s");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  // The history is written after hydration; wait for it before leaving the page.
  await page.waitForFunction(() => (localStorage.getItem("jp.viewed.v1") ?? "").includes("0000"));
  await page.goto("/");
  const rail = page.getByRole("region", { name: "Terakhir kamu lihat" });
  await expect(rail).toBeVisible();
  await expect(rail).toContainText("Disimpan di perangkat ini saja");
  await rail.getByRole("button", { name: "Hapus riwayat" }).click();
  await expect(rail).toHaveCount(0);
});
