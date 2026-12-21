import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("campaign links page has no a11y violations or horizontal overflow", async ({ page }) => {
  await page.goto("/admin/link");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ),
  ).toBe(true);
  const results = await new AxeBuilder({ page }).exclude(".font-hand").analyze();
  expect(results.violations).toEqual([]);
});

test("campaign links: sample link lists its UTM and QR downloads work", async ({
  page,
  request,
}) => {
  await page.goto("/admin/link");
  await expect(page.getByText("/go/igbio → /bio")).toBeVisible();
  const png = await request.get("/admin/qr/igbio?format=png");
  expect(png.status()).toBe(200);
  expect(png.headers()["content-type"]).toBe("image/png");
  const svg = await request.get("/admin/qr/igbio?format=svg");
  expect(svg.headers()["content-type"]).toBe("image/svg+xml");
  expect(await svg.text()).toContain("<svg");
  expect((await request.get("/admin/qr/Bad%20Code")).status()).toBe(400);
});

test("campaign links: the form validates and explains sample mode", async ({ page }) => {
  await page.goto("/admin/link");
  await page.getByRole("button", { name: "Buat tautan" }).first().click();
  const sheet = page.getByRole("dialog");
  await sheet.getByLabel("Nama").fill("Story tes");
  await sheet.getByLabel("Campaign").fill("last call");
  await sheet.getByRole("button", { name: "Buat tautan" }).click();
  await expect(sheet.getByText(/Campaign: huruf kecil/)).toBeVisible();
  await sheet.getByLabel("Campaign").fill("last-call");
  await sheet.getByRole("button", { name: "Buat tautan" }).click();
  await expect(sheet.getByText(/Mode contoh/)).toBeVisible();
});

test("short link redirects with UTM attached", async ({ request }) => {
  const res = await request.get("/go/igbio", { maxRedirects: 0 });
  expect(res.status()).toBe(302);
  const loc = res.headers()["location"]!;
  expect(loc).toContain("/bio");
  expect(loc).toContain("utm_source=instagram");
  expect(loc).toContain("utm_campaign=evergreen");
});
