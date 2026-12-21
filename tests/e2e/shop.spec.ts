import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const noOverflow = (page: import("@playwright/test").Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

for (const path of ["/", "/katalog", "/produk/adidas-campus-00s"]) {
  test(`${path} has no a11y violations or horizontal overflow`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    expect(await noOverflow(page)).toBe(true);
    const results = await new AxeBuilder({ page }).exclude(".font-hand").analyze();
    expect(results.violations).toEqual([]);
  });
}

test("catalog filters live in the URL and agree with the grid", async ({ page }) => {
  await page.goto("/katalog?brand=adidas");
  const showing = await page.getByText(/^Showing \d+ of \d+$/).textContent();
  const [, shown, total] = showing!.match(/Showing (\d+) of (\d+)/)!;
  expect(shown).toBe(total);
  const cards = await page.locator("ul li article, ul li a[href^='/produk/']").count();
  expect(cards).toBeGreaterThan(0);
  await expect(page.getByRole("link", { name: "Hapus filter Adidas" })).toBeVisible();
  await page.getByRole("link", { name: "Clear all" }).click();
  await expect(page).toHaveURL(/\/katalog$/);
});

test("unknown product returns 404", async ({ page }) => {
  const res = await page.goto("/produk/tidak-ada");
  expect(res?.status()).toBe(404);
});

test("add to Titipan, fill buyer data, then send the saved order via WhatsApp", async ({
  page,
}) => {
  await page.goto("/produk/adidas-campus-00s");
  // size is required when the product has variants
  await page.getByRole("button", { name: "Add to Titipan" }).click();
  await expect(page.getByText("Pilih ukuran dulu, atau tanya admin.")).toBeVisible();
  await page.getByRole("button", { name: "38", exact: true }).click();
  await page.getByRole("button", { name: "Add to Titipan" }).click();
  await page.getByRole("button", { name: /Titipan.*1 barang/ }).click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("Estimated total (1 items)")).toBeVisible();
  await expect(dialog.getByText("Rp610.000").first()).toBeVisible();

  await dialog.getByRole("button", { name: "Lanjut: data pembeli" }).click();
  await expect(dialog.getByRole("heading", { name: /Data pembeli/ })).toBeVisible();
  await expect(dialog.getByText("Batch 12")).toBeVisible();
  await dialog.getByLabel("Nama", { exact: true }).fill("Rani Contoh");
  await dialog.getByLabel("Nomor WhatsApp").fill("0812 3456 7890");
  await dialog.locator("label", { hasText: "Aku setuju data ini dipakai" }).click();
  const results = await new AxeBuilder({ page }).include('[role="dialog"]').analyze();
  expect(results.violations).toEqual([]);

  await dialog.getByRole("button", { name: "Kirim Titipan" }).click();
  await expect(dialog.getByRole("heading", { name: /Pesanan terkirim/ })).toBeVisible();
  await expect(dialog.getByTestId("order-number")).toHaveText("JP-261220-014");

  const open = dialog.getByRole("link", { name: /Buka WhatsApp/ });
  await expect(open).toHaveAttribute("href", /^https:\/\/wa\.me\/6285121804117\?text=/);
  const href = decodeURIComponent((await open.getAttribute("href"))!);
  expect(href).toContain("(order JP-261220-014)");
  expect(href).toContain("Adidas Campus 00s (Green) · size 38 · 1x · Rp610.000");
  expect(href).toContain("Estimasi total: Rp610.000");
  expect(href).toContain("/pesanan/demomenunggucekxxxxxxx");

  // the cart was emptied once the order was saved
  await dialog.getByRole("button", { name: "Lanjut belanja" }).click();
  await expect(page.getByRole("button", { name: /Titipan.*barang/ })).toHaveCount(0);
});
