import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("/bio: one column, buttons are plain links, batch pill ticks, picks and no overflow", async ({
  page,
}) => {
  await page.goto("/bio");
  await expect(page.getByRole("link", { name: "Jastip Premium, ke beranda" })).toBeVisible();
  const buttons = page.locator("main > ul").first().getByRole("link");
  await expect(buttons).toHaveCount(4);
  for (const l of await buttons.all()) {
    const box = await l.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(84);
  }
  // WhatsApp goes through plain wa.me, so it works inside Instagram and TikTok in-app browsers.
  await expect(page.getByRole("link", { name: /Chat admin/ })).toHaveAttribute(
    "href",
    /^https:\/\/wa\.me\/\d+$/,
  );
  await expect(page.getByText(/ditutup dalam/)).toBeVisible();
  await expect(page.getByRole("heading", { name: /Pilihan admin/ })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Menu utama" })).toHaveCount(0);

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);

  const results = await new AxeBuilder({ page }).exclude(".font-hand").analyze();
  expect(results.violations).toEqual([]);
});
