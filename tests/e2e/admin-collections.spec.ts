import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("collections page has no a11y violations or horizontal overflow", async ({ page }) => {
  await page.goto("/admin/koleksi");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ),
  ).toBe(true);
  const results = await new AxeBuilder({ page }).exclude(".font-hand").analyze();
  expect(results.violations).toEqual([]);
});

test("collections: lists sample collections with their kind", async ({ page }) => {
  await page.goto("/admin/koleksi");
  await expect(page.getByText("Year-end sale")).toBeVisible();
  await expect(page.getByText("Aturan otomatis")).toBeVisible();
  await expect(page.getByText(/barang pilihan/)).toBeVisible();
});

test("collections: slug follows the title, smart collections need a rule", async ({ page }) => {
  await page.goto("/admin/koleksi");
  await page.getByRole("button", { name: "Tambah koleksi" }).first().click();
  const sheet = page.getByRole("dialog");
  await sheet.getByLabel("Judul", { exact: true }).fill("Pilihan Natal 2026");
  await expect(sheet.getByLabel("Slug")).toHaveValue("pilihan-natal-2026");
  await sheet.getByLabel("Cara memilih barang").selectOption("smart");
  await sheet.getByRole("button", { name: "Simpan" }).click();
  await expect(sheet.getByText("Koleksi pintar butuh minimal satu aturan.")).toBeVisible();
  await sheet.getByLabel("Hemat minimal (%)").fill("25");
  await sheet.getByRole("button", { name: "Simpan" }).click();
  await expect(sheet.getByText(/Mode contoh/)).toBeVisible();
});
