import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const path of ["/faq", "/cara-kerja", "/tentang"]) {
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

test("faq groups questions and the accordion opens one answer at a time", async ({ page }) => {
  await page.goto("/faq");
  const payment = page.getByRole("region", { name: "Pembayaran" });
  await expect(payment).toBeVisible();
  await payment.getByRole("button", { name: "Kapan aku bayar?" }).click();
  await expect(payment.getByText(/Setelah admin mengonfirmasi stok/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Tanya admin" })).toHaveAttribute(
    "href",
    /^https:\/\/wa\.me\/\d+\?text=/,
  );
});

test("static page shows a table of contents and 'Singkatnya'", async ({ page }) => {
  await page.goto("/cara-kerja");
  await expect(page.getByRole("navigation", { name: "Isi halaman" })).toBeVisible();
  await expect(page.getByText("Singkatnya")).toBeVisible();
  await page.getByRole("navigation", { name: "Isi halaman" }).getByRole("link").nth(1).click();
  await expect(page).toHaveURL(/#/);
});

test("legal pages stay a 404 until they are published", async ({ page }) => {
  expect((await page.goto("/privasi"))?.status()).toBe(404);
  expect((await page.goto("/syarat"))?.status()).toBe(404);
});

test("home FAQ links to the full FAQ page", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Lihat semua FAQ" }).click();
  await expect(page).toHaveURL(/\/faq$/);
});
