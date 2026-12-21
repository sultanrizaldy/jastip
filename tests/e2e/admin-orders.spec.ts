import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Sample mode: the admin session is a fake owner and writes are refused with a sample-mode message.
// Fixture orders are JP-261220-014 (fx-order-14) .. -022 (fx-order-22).

test.describe("order inbox", () => {
  test("lists orders per tab with counts and a search that crosses tabs", async ({ page }) => {
    await page.goto("/admin/pesanan");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("pesanan");
    await expect(page.getByRole("navigation", { name: "Tab pesanan" })).toBeVisible();
    await expect(page.getByRole("link", { name: /JP-261220-014/ })).toBeVisible();

    await page.getByRole("link", { name: /Selesai/ }).click();
    await expect(page).toHaveURL(/tab=selesai/);
    await expect(page.getByRole("link", { name: /JP-261220-014/ })).toHaveCount(0);

    await page.getByLabel("Cari nomor, nama, atau WhatsApp").fill("0812 3456 7890");
    await page.getByRole("button", { name: "Cari" }).click();
    await expect(page.getByText(/hasil untuk/)).toBeVisible();
    await expect(page.getByRole("link", { name: /JP-261220-014/ })).toBeVisible();
  });

  test("search without a match shows the empty state", async ({ page }) => {
    await page.goto("/admin/pesanan?q=zzzzzz");
    await expect(page.getByRole("heading", { name: /Tidak ada yang/ })).toBeVisible();
  });

  test("has no a11y violations or horizontal overflow", async ({ page }) => {
    await page.goto("/admin/pesanan");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
    const results = await new AxeBuilder({ page }).exclude(".font-hand").analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe("order detail", () => {
  test("shows items, buyer, payments and history", async ({ page }) => {
    await page.goto("/admin/pesanan/fx-order-14");
    await expect(page.getByTestId("admin-order-number")).toHaveText("JP-261220-014");
    await expect(page.getByRole("heading", { name: "Barang" })).toBeVisible();
    await expect(page.getByText("Rani Wulandari")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Pembayaran", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Riwayat" })).toBeVisible();
  });

  test("unknown order shows the not-found page", async ({ page }) => {
    await page.goto("/admin/pesanan/tidak-ada");
    await expect(page.getByRole("heading", { name: "Halaman ini tidak ada" })).toBeVisible();
  });

  test("WhatsApp composer pre-fills the suggested template and links to the buyer", async ({
    page,
  }) => {
    await page.goto("/admin/pesanan/fx-order-14");
    await expect(page.getByLabel("Isi pesan")).toHaveValue(/Hai Rani,.*\(order JP-261220-014\)/);
    await page.getByLabel("Templat").selectOption("cancelled");
    await expect(page.getByLabel("Isi pesan")).toHaveValue(/dibatalkan/);
    const href = await page.getByRole("link", { name: "Buka WhatsApp" }).getAttribute("href");
    expect(href).toMatch(/^https:\/\/wa\.me\/6281234567890\?text=/);
    expect(decodeURIComponent(href!)).toContain("dibatalkan");
  });

  test("editing the message keeps the edit in the link", async ({ page }) => {
    await page.goto("/admin/pesanan/fx-order-14");
    await page.getByLabel("Isi pesan").fill("Halo, tes manual.");
    const href = await page.getByRole("link", { name: "Buka WhatsApp" }).getAttribute("href");
    expect(decodeURIComponent(href!)).toContain("Halo, tes manual.");
  });

  test("writes are refused in sample mode instead of pretending to save", async ({ page }) => {
    await page.goto("/admin/pesanan/fx-order-14");
    await page.getByRole("button", { name: "Ada", exact: true }).first().click();
    await expect(page.getByText(/Mode contoh/)).toBeVisible();
  });

  test("cancel needs a reason before the button works", async ({ page }) => {
    await page.goto("/admin/pesanan/fx-order-14");
    await page.getByRole("button", { name: "Batalkan", exact: true }).click();
    const confirm = page.getByRole("button", { name: "Batalkan pesanan" });
    await expect(confirm).toBeDisabled();
    await page.getByLabel("Alasan pembatalan").fill("Stok habis");
    await expect(confirm).toBeEnabled();
  });

  test("a proof waiting for review can be verified or rejected with a reason", async ({ page }) => {
    await page.goto("/admin/pesanan/fx-order-17");
    await expect(page.getByText("Menunggu dicek").first()).toBeVisible();
    await page.getByRole("button", { name: "Tolak", exact: true }).click();
    const reject = page.getByRole("button", { name: "Tolak bukti" });
    await expect(reject).toBeDisabled();
    await page.getByLabel("Alasan ditolak").fill("Nominal kurang");
    await expect(reject).toBeEnabled();
  });

  test("has no a11y violations or horizontal overflow on mobile and desktop", async ({ page }) => {
    for (const size of [
      { width: 375, height: 800 },
      { width: 1280, height: 900 },
    ]) {
      await page.setViewportSize(size);
      await page.goto("/admin/pesanan/fx-order-17");
      await expect(page.getByTestId("admin-order-number")).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        ),
      ).toBe(true);
      const results = await new AxeBuilder({ page }).exclude(".font-hand").analyze();
      expect(results.violations).toEqual([]);
    }
  });
});
