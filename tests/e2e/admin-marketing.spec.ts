import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const KINDS = ["announcement", "hero", "banner", "highlight", "bio"];

for (const kind of KINDS) {
  test(`/admin/marketing/${kind} lists modules without a11y violations or overflow`, async ({
    page,
  }) => {
    await page.goto(`/admin/marketing/${kind}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Tambah / }).first()).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
    const results = await new AxeBuilder({ page }).exclude(".font-hand").analyze();
    expect(results.violations).toEqual([]);
  });
}

test("unknown marketing kind shows the not-found page", async ({ page }) => {
  await page.goto("/admin/marketing/tidak-ada");
  await expect(page.getByRole("heading", { name: "Halaman ini tidak ada" })).toBeVisible();
});

test("announcements show a live status and the limit hint", async ({ page }) => {
  await page.goto("/admin/marketing/announcement");
  await expect(page.getByText("Tayang").first()).toBeVisible();
  await expect(page.getByText(/dari 3 sedang tayang/)).toBeVisible();
});

test("form validates on the server before anything is saved", async ({ page }) => {
  await page.goto("/admin/marketing/highlight");
  await page.getByRole("button", { name: "Tambah highlight" }).first().click();
  const sheet = page.getByRole("dialog");
  await sheet.getByLabel("Label").fill("Sale");
  await sheet.getByLabel("Tujuan").fill("/katalog");
  await sheet.getByRole("button", { name: "Simpan" }).click();
  await expect(sheet.getByText("Foto wajib diisi.")).toBeVisible();
});

test("hero form shows the spotlight product rule", async ({ page }) => {
  await page.goto("/admin/marketing/hero");
  await page.getByRole("button", { name: "Tambah slide hero" }).first().click();
  const sheet = page.getByRole("dialog");
  await sheet.getByLabel("Template").selectOption("spotlight");
  await sheet.getByLabel("Judul").fill("Satu pilihan");
  await sheet.getByRole("button", { name: "Simpan" }).click();
  await expect(sheet.getByText("Template Spotlight butuh satu produk.")).toBeVisible();
});
