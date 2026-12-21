import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("dashboard shows friendly empty states and has no a11y violations or overflow", async ({
  page,
}) => {
  await page.goto("/admin");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(
    page.getByText("Belum ada data. Bagikan link bio atau link kampanye untuk mulai."),
  ).toBeVisible();
  await expect(page.getByText("Belum ada klik WhatsApp.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Buat link kampanye" })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ),
  ).toBe(true);
  const results = await new AxeBuilder({ page }).exclude(".font-hand").analyze();
  expect(results.violations).toEqual([]);
});

test("dashboard lists marketing modules with how many are live", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByRole("link", { name: /Announcement: \d+ tayang/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Hero: \d+ tayang/ })).toBeVisible();
});
