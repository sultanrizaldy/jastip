import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("promotions page has no a11y violations or horizontal overflow", async ({ page }) => {
  await page.goto("/admin/promosi");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ),
  ).toBe(true);
  const results = await new AxeBuilder({ page }).exclude(".font-hand").analyze();
  expect(results.violations).toEqual([]);
});

test("promotions: sample promo is listed as off and the form validates", async ({ page }) => {
  await page.goto("/admin/promosi");
  await expect(page.getByText("Contoh: Weekend sale 10%")).toBeVisible();
  await expect(page.getByText("Nonaktif", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Tambah promosi" }).first().click();
  const sheet = page.getByRole("dialog");
  await sheet.getByLabel("Nama promosi").fill("Tes");
  await sheet.getByLabel("Potongan (%)").fill("95");
  await sheet.getByRole("button", { name: "Simpan" }).click();
  await expect(sheet.getByText("Persen potongan 1 sampai 90.")).toBeVisible();
});

test("promotions: impact preview shows count, example and sample-mode save", async ({ page }) => {
  await page.goto("/admin/promosi");
  await page.getByRole("button", { name: "Tambah promosi" }).first().click();
  const sheet = page.getByRole("dialog");
  await sheet.getByLabel("Nama promosi").fill("Sale tes");
  await sheet.getByRole("button", { name: "Cek dampak" }).click();
  await expect(sheet.getByText(/Mempengaruhi \d+ barang/)).toBeVisible();
  await expect(sheet.getByText(/Contoh: .* → /)).toBeVisible();
  await sheet.getByRole("button", { name: "Simpan" }).click();
  await expect(sheet.getByText(/Mode contoh/)).toBeVisible();
});

test("promotions: a brand scope needs at least one item", async ({ page }) => {
  await page.goto("/admin/promosi");
  await page.getByRole("button", { name: "Tambah promosi" }).first().click();
  const sheet = page.getByRole("dialog");
  await sheet.getByLabel("Nama promosi").fill("Brand tes");
  await sheet.getByLabel("Berlaku untuk").selectOption("brand");
  await sheet.getByRole("button", { name: "Simpan" }).click();
  await expect(sheet.getByText("Pilih minimal satu item.")).toBeVisible();
});
