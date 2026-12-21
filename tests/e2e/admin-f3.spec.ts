import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const audit = async (page: import("@playwright/test").Page) => {
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ),
  ).toBe(true);
  const results = await new AxeBuilder({ page }).exclude(".font-hand").analyze();
  expect(results.violations).toEqual([]);
};

test.describe("batches", () => {
  test("lists batches, filters by status and links to the shopping list", async ({ page }) => {
    await page.goto("/admin/pesanan/batch");
    await expect(page.getByText("Batch 12", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Selesai", exact: true }).click();
    await expect(page.getByText("Batch 12", { exact: true })).toHaveCount(0);
    await expect(page.getByText("Batch 11", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Semua", exact: true }).click();
    await page.getByRole("link", { name: "Daftar belanja" }).first().click();
    await expect(page).toHaveURL(/\/admin\/pesanan\/batch\/fx-batch-12/);
  });

  test("shopping list groups by brand and sums sizes", async ({ page }) => {
    await page.goto("/admin/pesanan/batch/fx-batch-12");
    await expect(page.getByRole("heading", { name: "Adidas" })).toBeVisible();
    await expect(page.getByText("Campus 00s · Green")).toBeVisible();
    await expect(page.getByText("40 · 41")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Nike" })).toBeVisible();
  });

  test("unknown batch shows the not-found page", async ({ page }) => {
    await page.goto("/admin/pesanan/batch/tidak-ada");
    await expect(page.getByRole("heading", { name: "Halaman ini tidak ada" })).toBeVisible();
  });

  test("editor validates the closing time and sample mode refuses to save", async ({ page }) => {
    await page.goto("/admin/pesanan/batch");
    await page.getByRole("button", { name: "Batch baru" }).first().click();
    await page.getByLabel("Nama batch").fill("Batch 14");
    await page.locator("#batch-form").getByLabel("Buka", { exact: true }).fill("2027-02-01T09:00");
    await page.locator("#batch-form").getByLabel("Tutup", { exact: true }).fill("2027-01-31T09:00");
    await page.getByRole("button", { name: "Simpan batch" }).click();
    await expect(page.getByText("Waktu tutup harus setelah waktu buka.")).toBeVisible();
    await page.locator("#batch-form").getByLabel("Tutup", { exact: true }).fill("2027-02-10T09:00");
    await page.getByRole("button", { name: "Simpan batch" }).click();
    await expect(page.getByText(/Mode contoh/)).toBeVisible();
  });

  for (const path of ["/admin/pesanan/batch", "/admin/pesanan/batch/fx-batch-12"]) {
    test(`${path} has no a11y violations or overflow`, async ({ page }) => {
      await page.goto(path);
      await audit(page);
    });
  }
});

test.describe("promo codes", () => {
  test("shows each code with its state and usage", async ({ page }) => {
    await page.goto("/admin/pesanan/kode");
    await expect(page.getByText("TAHUNBARU")).toBeVisible();
    await expect(page.getByText("12 / 50")).toBeVisible();
    await expect(page.getByText("4 / ∞")).toBeVisible();
    await expect(page.getByText("Habis", { exact: true })).toBeVisible();
    await expect(page.getByText("Direncanakan", { exact: true })).toBeVisible();
  });

  test("editor rejects a bad code and a missing value", async ({ page }) => {
    await page.goto("/admin/pesanan/kode");
    await page.getByRole("button", { name: "Kode baru" }).first().click();
    await page.getByLabel("Kode", { exact: true }).fill("ab");
    await page.getByLabel(/Nilai/).fill("5000");
    await page.getByRole("button", { name: "Simpan kode" }).click();
    await expect(page.getByText(/Kode 3 sampai 24 karakter/)).toBeVisible();
    await page.getByLabel("Kode", { exact: true }).fill("MUSIM");
    await page.getByLabel(/Nilai/).fill("");
    await page.getByRole("button", { name: "Simpan kode" }).click();
    await expect(page.getByText("Isi nilai potongannya.")).toBeVisible();
    await page.getByLabel(/Nilai/).fill("5000");
    await page.getByRole("button", { name: "Simpan kode" }).click();
    await expect(page.getByText(/Mode contoh/)).toBeVisible();
  });

  test("fee waiver hides the value field", async ({ page }) => {
    await page.goto("/admin/pesanan/kode");
    await page.getByRole("button", { name: "Kode baru" }).first().click();
    await page.getByLabel("Jenis").selectOption("fee_waiver");
    await expect(page.getByLabel(/Nilai/)).toHaveCount(0);
  });

  test("has no a11y violations or overflow", async ({ page }) => {
    await page.goto("/admin/pesanan/kode");
    await audit(page);
  });
});

test.describe("customers", () => {
  test("masks numbers in the list and finds a customer by the last digits", async ({ page }) => {
    await page.goto("/admin/pelanggan");
    await expect(page.getByText("0812 •••• 7890")).toBeVisible();
    await expect(page.getByText("6281234567890")).toHaveCount(0);
    await page.getByLabel("Cari nama atau nomor").fill("2210");
    await page.getByRole("button", { name: "Cari" }).click();
    await expect(page.getByText("Dinda Pratiwi")).toBeVisible();
    await expect(page.getByText("Rani Wulandari")).toHaveCount(0);
  });

  test("detail shows consent and order history, and anonymizing needs confirmation", async ({
    page,
  }) => {
    await page.goto("/admin/pelanggan/fx-cust-1");
    await expect(page.getByRole("heading", { level: 1, name: "Rani Wulandari" })).toBeVisible();
    await expect(page.getByText(/Kebijakan privasi v1/)).toBeVisible();
    await expect(page.getByRole("link", { name: "JP-261220-014" })).toBeVisible();
    await page.getByRole("button", { name: "Anonimkan", exact: true }).click();
    await expect(page.getByText("Anonimkan pelanggan ini?")).toBeVisible();
    await page.getByRole("button", { name: "Ya, anonimkan" }).click();
    await expect(page.getByText(/Mode contoh/)).toBeVisible();
  });

  test("unknown customer shows the not-found page", async ({ page }) => {
    await page.goto("/admin/pelanggan/tidak-ada");
    await expect(page.getByRole("heading", { name: "Halaman ini tidak ada" })).toBeVisible();
  });

  for (const path of ["/admin/pelanggan", "/admin/pelanggan/fx-cust-1"]) {
    test(`${path} has no a11y violations or overflow`, async ({ page }) => {
      await page.goto(path);
      await audit(page);
    });
  }
});

test.describe("payment settings", () => {
  test("shows the sample account and validates before saving", async ({ page }) => {
    await page.goto("/admin/pengaturan/pembayaran");
    await expect(page.getByLabel("Bank 1")).toHaveValue("BCA");
    await page.getByLabel("Nomor rekening").fill("12AB");
    await page.getByRole("button", { name: "Simpan pengaturan pembayaran" }).click();
    await expect(page.getByText(/hanya angka, spasi, atau strip/)).toBeVisible();
    await page.getByLabel("Nomor rekening").fill("123 456 7890");
    await page.getByRole("button", { name: "Simpan pengaturan pembayaran" }).click();
    await expect(page.getByText(/Mode contoh/)).toBeVisible();
  });

  test("has no a11y violations or overflow", async ({ page }) => {
    await page.goto("/admin/pengaturan/pembayaran");
    await audit(page);
  });
});
