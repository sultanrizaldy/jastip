import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("home renders with design tokens and no a11y violations", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("jasa titip");
  await expect(page.getByRole("heading", { level: 2, name: /Titip dari/ })).toContainText("Outlet");

  const bg = await page.evaluate(
    () => getComputedStyle(document.body.parentElement!).backgroundColor,
  );
  expect(bg).toBe("rgb(255, 255, 255)"); // --color-white (latar halaman)

  const results = await new AxeBuilder({ page }).exclude(".font-hand").analyze();
  expect(results.violations).toEqual([]);
});

test("no horizontal overflow", async ({ page }) => {
  await page.goto("/");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
});

test("security headers are present", async ({ request }) => {
  const res = await request.get("/");
  const h = res.headers();
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
});
