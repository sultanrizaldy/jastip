import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("component gallery has no a11y violations or horizontal overflow", async ({ page }) => {
  await page.goto("/dev/components");
  await expect(page.getByRole("heading", { name: "Pustaka komponen" })).toBeVisible();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);

  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("content is visible without animation", async ({ page }) => {
    await page.goto("/dev/components");
    const hidden = await page.evaluate(
      () =>
        [...document.querySelectorAll(".reveal")].filter(
          (el) => getComputedStyle(el).opacity === "0",
        ).length,
    );
    expect(hidden).toBe(0);
  });
});
