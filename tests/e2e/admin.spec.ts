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

for (const path of [
  "/admin",
  "/admin/produk",
  "/admin/produk?status=draft",
  "/admin/katalog/brand",
  "/admin/katalog/kategori",
  "/admin/katalog/tag",
]) {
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

for (const path of ["/admin/produk/baru", "/admin/produk/00000000-0000-4000-8000-000000000001"]) {
  test(`${path} editor is a11y clean without horizontal overflow`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await noOverflow(page)).toBe(true);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });
}

test("new product: selling price follows the suggestion until edited, preview stays in sync", async ({
  page,
}) => {
  await page.goto("/admin/produk/baru");
  await page.getByLabel("Harga toko (label)").fill("1700000");
  await page.getByLabel("Harga setelah diskon toko").fill("510000");
  await expect(page.getByLabel("Harga jual")).toHaveValue("610000");
  await expect(page.getByText("Saran: Rp610.000")).toBeVisible();
  await expect(
    page.getByRole("complementary", { name: "Pratinjau" }).getByText("Rp610.000").last(),
  ).toBeVisible();
  await page.getByLabel("Harga jual").fill("700000");
  await page.getByLabel("Fee jastip").fill("150000");
  await expect(page.getByLabel("Harga jual")).toHaveValue("700000");
});

test("saving in sample mode explains why nothing is stored and keeps the form", async ({
  page,
}) => {
  await page.goto("/admin/produk/baru");
  await page.getByLabel("Nama produk").fill("Contoh");
  await page.getByLabel("Harga toko (label)").fill("1000000");
  await page.getByRole("button", { name: "Simpan draf" }).click();
  await expect(page.getByText(/Mode contoh/).first()).toBeVisible();
  await expect(page.getByLabel("Nama produk")).toHaveValue("Contoh");
});

test("bulk bar previews price changes and flags large swings", async ({ page }) => {
  await page.goto("/admin/produk");
  await page.getByRole("checkbox", { name: /Pilih Adidas Campus 00s/ }).check();
  await expect(page.getByText("1 dipilih")).toBeVisible();
  await page.getByRole("button", { name: "Ubah harga" }).click();
  const preview = page.getByLabel("Pratinjau perubahan harga");
  await expect(preview).toContainText("Rp610.000");
  await expect(preview).toContainText("Rp671.000 (+10%)");
  await page.getByLabel("Jumlah").fill("80");
  await expect(page.getByText(/berubah lebih dari 50%/)).toBeVisible();
});

test("import dry run reports creates, updates and per-line errors without saving", async ({
  page,
}) => {
  await page.goto("/admin/produk/impor");
  const csv =
    "brand,category,name,store_price,selling_price,slug\n" +
    "Adidas,Sneakers,Baru,1000000,800000,\n" +
    "Adidas,Sneakers,Campus,1700000,610000,adidas-campus-00s\n" +
    "Merek Asing,Sneakers,X,1,1,\n";
  await page
    .getByLabel("File CSV")
    .setInputFiles({ name: "uji.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
  await expect(
    page.getByRole("status").filter({ hasText: "Belum ada yang disimpan" }),
  ).toBeVisible();
  await expect(
    page.getByRole("status").filter({ hasText: "Belum ada yang disimpan" }),
  ).toContainText("error 1");
  await expect(page.getByLabel("Baris bermasalah")).toContainText("Baris 4");
  await page.goto("/admin/produk/impor");
  await expect(page.getByRole("link", { name: "Ekspor katalog saat ini" })).toBeVisible();
});

test("export returns a CSV with the template header", async ({ request }) => {
  const res = await request.get("/admin/produk/ekspor");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("text/csv");
  expect(await res.text()).toContain("legacy_id,slug,brand,category,name");
});

test("import page is a11y clean", async ({ page }) => {
  await page.goto("/admin/produk/impor");
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test("taxonomy: unknown kind shows not-found, form validates and sample mode keeps the sheet open", async ({
  page,
}) => {
  await page.goto("/admin/katalog/warna");
  await expect(page.getByRole("heading", { name: "Halaman ini tidak ada" })).toBeVisible();

  await page.goto("/admin/katalog/brand");
  await page.getByRole("button", { name: "Tambah brand" }).first().click();
  await page.getByLabel("Nama").fill("Brand Contoh Baru");
  await expect(page.getByLabel("Slug")).toHaveValue("brand-contoh-baru");
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByText(/Mode contoh/)).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test("taxonomy: items in use cannot be deleted", async ({ page }) => {
  await page.goto("/admin/katalog/kategori");
  const firstDelete = page.getByRole("button", { name: "Hapus" }).first();
  await expect(firstDelete).toBeDisabled();
});

test("saved views: chips link to filtered lists and saving explains sample mode", async ({
  page,
}) => {
  await page.goto("/admin/produk");
  await page.getByRole("link", { name: "Draf", exact: true }).click();
  await expect(page).toHaveURL(/status=draft/);
  await expect(page.getByRole("link", { name: "Draf", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await page.getByRole("button", { name: "Simpan tampilan ini" }).click();
  await page.getByLabel("Nama tampilan").fill("Draf minggu ini");
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(page.getByText(/Mode contoh/)).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test("ring editor: drag draws a ring preview, sliders adjust it, sample mode explains it is not saved", async ({
  page,
}) => {
  await page.goto("/admin/produk/00000000-0000-4000-8000-000000000001");
  await page.getByRole("button", { name: "Ring dan catatan foto 1" }).click();
  const dialog = page.getByRole("dialog", { name: "Ring dan catatan foto" });
  await expect(dialog).toBeVisible();
  const surface = dialog.locator("div.touch-none");
  // The sheet slides in from the bottom on mobile: wait until it stops moving before dragging.
  let box = (await surface.boundingBox())!;
  await expect
    .poll(async () => {
      const now = (await surface.boundingBox())!;
      const settled = now.y === box.y && now.x === box.x;
      box = now;
      return settled;
    })
    .toBe(true);
  await expect(surface.locator("svg")).toHaveCount(0);

  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.3);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.6, { steps: 5 });
  await page.mouse.up();
  await expect(surface.locator("svg")).toHaveCount(1);

  // The slider alternative moves the same ring (no pointer needed).
  const width = dialog.getByLabel("Lebar");
  const before = await width.inputValue();
  await width.fill("800");
  expect(await width.inputValue()).not.toBe(before);

  await dialog.getByLabel("Catatan tulisan tangan").fill("Diskon asli di toko");
  await expect(dialog.getByText("19/40")).toBeVisible();
  await dialog.getByRole("button", { name: "Hapus ring" }).click();
  await expect(surface.locator("svg")).toHaveCount(0);

  await dialog.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByText(/Mode contoh/)).toBeVisible();
});
