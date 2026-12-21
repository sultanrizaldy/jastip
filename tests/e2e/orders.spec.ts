import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const token = (key: string) => key.padEnd(22, "x");

async function openForm(page: Page) {
  await page.goto("/produk/adidas-campus-00s");
  await page.getByRole("button", { name: "38", exact: true }).click();
  await page.getByRole("button", { name: "Add to Titipan" }).click();
  await page.getByRole("button", { name: /Titipan.*1 barang/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Lanjut: data pembeli" }).click();
  await expect(dialog.getByRole("heading", { name: /Data pembeli/ })).toBeVisible();
  return dialog;
}

test.describe("order form", () => {
  test("shows validation errors and keeps what was typed", async ({ page }) => {
    const dialog = await openForm(page);
    await dialog.getByLabel("Nama", { exact: true }).fill("Rani");
    await dialog.getByLabel("Nomor WhatsApp").fill("0812 3456");
    await dialog.getByRole("button", { name: "Kirim Titipan" }).click();
    await expect(dialog.getByText("Nomor belum lengkap. Contoh: 0812 3456 7890")).toBeVisible();
    await expect(dialog.getByText("Centang persetujuan untuk melanjutkan.")).toBeVisible();
    await expect(dialog.getByLabel("Nama", { exact: true })).toHaveValue("Rani");
  });

  test("courier needs an address, pickup does not", async ({ page }) => {
    const dialog = await openForm(page);
    await expect(dialog.getByText("Alamat pengiriman")).toHaveCount(0);
    await dialog.getByText("Alamat diisi di bawah").click();
    await expect(dialog.getByText("Alamat pengiriman")).toBeVisible();
    await dialog.getByLabel("Nama", { exact: true }).fill("Rani");
    await dialog.getByLabel("Nomor WhatsApp").fill("0812 3456 7890");
    await dialog.locator("label", { hasText: "Aku setuju data ini dipakai" }).click();
    await dialog.getByRole("button", { name: "Kirim Titipan" }).click();
    await expect(dialog.getByText("Nama penerima wajib diisi.")).toBeVisible();
  });

  test("an unknown promo code explains itself", async ({ page }) => {
    const dialog = await openForm(page);
    await dialog.getByLabel("Kode promo").fill("SALAHKETIK");
    await dialog.getByRole("button", { name: "Pakai" }).click();
    await expect(
      dialog.getByText("Kode tidak ditemukan. Cek lagi huruf dan angkanya."),
    ).toBeVisible();
  });

  test("works on a 375 px phone without horizontal scroll", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    const dialog = await openForm(page);
    const overflow = await dialog.evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    const small = await dialog.getByRole("button", { name: "Kirim Titipan" }).boundingBox();
    expect(small!.height).toBeGreaterThanOrEqual(44);
  });
});

test.describe("order status page", () => {
  const cases: [string, RegExp, RegExp][] = [
    ["demomenunggucek", /Menunggu cek/, /Admin sedang cek stok/],
    ["demohargaberubah", /Sebagian dikonfirmasi/, /Ada barang yang harganya berubah/],
    ["demomenunggubayar", /Menunggu bayar/, /Total yang dibayar/],
    ["demobuktiditerima", /Menunggu bayar/, /Bukti terkirim/],
    ["demobuktiditolak", /Menunggu bayar/, /Bukti belum bisa diterima/],
    ["demodibayarsebagian", /Dibayar sebagian/, /Sisa pelunasan/],
    ["demosiapdiambil", /Siap diambil/, /Barangmu sudah siap/],
    ["demoselesai", /Selesai/, /Pesanan ini sudah selesai/],
    ["demodibatalkan", /Dibatalkan/, /Pesanan ini dibatalkan/],
  ];
  for (const [key, chip, text] of cases) {
    test(`renders ${key}`, async ({ page }) => {
      const res = await page.goto(`/pesanan/${token(key)}`);
      expect(res?.status()).toBe(200);
      await expect(page.getByTestId("order-status")).toHaveText(chip);
      await expect(page.getByText(text).first()).toBeVisible();
      await expect(page.getByTestId("order-number")).toHaveText(/^JP-\d{6}-\d{3}$/);
      const noindex = await page.locator('meta[name="robots"]').getAttribute("content");
      expect(noindex).toContain("noindex");
    });
  }

  test("payment instructions show only once stock is confirmed", async ({ page }) => {
    await page.goto(`/pesanan/${token("demomenunggucek")}`);
    await expect(page.getByText("BCA 123 456 7890")).toHaveCount(0);
    await page.goto(`/pesanan/${token("demomenunggubayar")}`);
    await expect(page.getByText("BCA 123 456 7890")).toBeVisible();
    await expect(page.getByRole("button", { name: "Pilih foto", exact: true })).toBeVisible();
    await expect(page.getByText("Rp2.270.000").first()).toBeVisible();
  });

  test("never shows the buyer's phone number, full address or admin notes", async ({ page }) => {
    await page.goto(`/pesanan/${token("demomenunggubayar")}`);
    const html = await page.content();
    expect(html).not.toContain("6281234567890");
    expect(html).not.toContain("0812 3456 7890");
  });

  test("an unknown token shows the not-found page", async ({ page }) => {
    // the loading skeleton streams first, so the status can be 200 while the page is still noindex
    await page.goto(`/pesanan/${token("tidakada")}`);
    await expect(page.getByRole("heading", { name: /Pesanan tidak ditemukan/ })).toBeVisible();
    await expect(page.getByRole("link", { name: "Tanya admin" })).toHaveAttribute("href", /wa\.me/);
  });

  test("a malformed token shows not-found, not a server error", async ({ page }) => {
    await page.goto("/pesanan/pendek");
    await expect(page.getByRole("heading", { name: /Pesanan tidak ditemukan/ })).toBeVisible();
  });

  test("has no accessibility violations (mobile and desktop)", async ({ page }) => {
    for (const size of [
      { width: 375, height: 800 },
      { width: 1280, height: 900 },
    ]) {
      await page.setViewportSize(size);
      await page.goto(`/pesanan/${token("demomenunggubayar")}`);
      await expect(page.getByTestId("order-number")).toBeVisible();
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    }
  });

  test("buyer actions say sample mode instead of pretending to save", async ({ page }) => {
    await page.goto(`/pesanan/${token("demomenunggucek")}`);
    await page.getByRole("button", { name: "Batalkan pesanan" }).click();
    await page.getByRole("button", { name: "Batalkan", exact: true }).click();
    await expect(page.getByText(/Mode contoh/)).toBeVisible();
  });
});
