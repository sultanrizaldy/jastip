import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const path of ["/admin/pengaturan", "/admin/konten/faq", "/admin/konten/halaman"]) {
  test(`${path} has no a11y violations or horizontal overflow`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
    const results = await new AxeBuilder({ page }).exclude(".font-hand").analyze();
    expect(results.violations).toEqual([]);
  });
}

test("unknown content tab shows the not-found page", async ({ page }) => {
  await page.goto("/admin/konten/tidak-ada");
  await expect(page.getByRole("heading", { name: "Halaman ini tidak ada" })).toBeVisible();
});

test("settings: invalid WhatsApp number is rejected, valid input explains sample mode", async ({
  page,
}) => {
  await page.goto("/admin/pengaturan");
  await page.getByLabel("Nomor WhatsApp").fill("+62 812");
  await page.getByRole("button", { name: "Simpan pengaturan" }).click();
  await expect(page.getByText(/diawali 62 tanpa \+ atau spasi/)).toBeVisible();
  await page.getByLabel("Nomor WhatsApp").fill("6281234567890");
  await page.getByRole("button", { name: "Simpan pengaturan" }).click();
  await expect(page.getByText(/Mode contoh/)).toBeVisible();
});

test("settings: placeholder social handles are flagged as examples", async ({ page }) => {
  await page.goto("/admin/pengaturan");
  await expect(page.getByLabel(/masih contoh/)).toBeChecked();
  await expect(page.getByText(/Hapus centang setelah kamu mengisi akun/)).toBeVisible();
});

test("faq: list shows groups and the form validates", async ({ page }) => {
  await page.goto("/admin/konten/faq");
  await expect(page.getByText("Kapan aku bayar?")).toBeVisible();
  await page.getByRole("button", { name: "Tambah pertanyaan" }).first().click();
  const sheet = page.getByRole("dialog");
  await sheet.getByLabel("Pertanyaan").fill("Apakah ada garansi?");
  await sheet.getByRole("button", { name: "Simpan" }).click();
  await expect(sheet.getByText("Jawaban wajib diisi.")).toBeVisible();
});

test("static pages: legal pages are drafts and locked until reviewed", async ({ page }) => {
  await page.goto("/admin/konten/halaman");
  await expect(page.getByText(/halaman hukum, butuh tinjauan/).first()).toBeVisible();
  await page
    .getByRole("listitem")
    .filter({ hasText: "Kebijakan privasi" })
    .getByRole("button", { name: "Ubah" })
    .click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByText(/Tayangkan hanya setelah teksnya ditinjau/)).toBeVisible();
  await sheet.getByText("Tayangkan", { exact: true }).click();
  await sheet.getByRole("button", { name: "Simpan" }).click();
  await expect(
    sheet.getByText(/baru bisa tayang setelah owner mencentang Sudah ditinjau/),
  ).toBeVisible();
});
