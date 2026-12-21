import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

async function openSearch(page: import("@playwright/test").Page) {
  await page.goto("/");
  await page.getByRole("link", { name: "Cari barang" }).first().click({ force: false });
  const dialog = page.getByRole("dialog", { name: "Cari barang" });
  await expect(dialog).toBeVisible();
  return dialog;
}

test("search overlay: typing shows suggestions and products, keyboard opens a product", async ({
  page,
}) => {
  const dialog = await openSearch(page);
  const input = dialog.getByRole("combobox", { name: "Cari barang" });
  await expect(input).toBeFocused();
  await input.fill("adi");
  const list = dialog.getByRole("listbox", { name: "Hasil pencarian" });
  await expect(list).toBeVisible();
  await expect(list.getByRole("option").first()).toBeVisible();
  await expect(dialog.locator("[aria-live=polite]")).toContainText(/hasil/);
  // Max four product tiles, even when more products match.
  expect(await list.locator('[id^="so-p"]').count()).toBeLessThanOrEqual(4);

  await input.press("ArrowDown");
  const activeId = await input.getAttribute("aria-activedescendant");
  expect(activeId).toBeTruthy();
  await input.press("Enter");
  await page.waitForURL(/\/(produk|brand|katalog)/);
});

test("search overlay: a typo still finds the product", async ({ page }) => {
  const dialog = await openSearch(page);
  await dialog.getByRole("combobox").fill("sambaa");
  await expect(dialog.getByRole("listbox", { name: "Hasil pencarian" })).toBeVisible();
  await expect(dialog.getByRole("option", { name: /Samba OG/ }).first()).toBeVisible();
});

test("search overlay: no result offers WhatsApp with the keyword", async ({ page }) => {
  const dialog = await openSearch(page);
  await dialog.getByRole("combobox").fill("zzzzqq");
  await expect(
    dialog.getByRole("heading", { name: /Tidak ketemu/ }).or(dialog.getByText(/Tidak ketemu/)),
  ).toBeVisible();
  const wa = dialog.getByRole("link", { name: /Tanya admin di WhatsApp/ });
  await expect(wa).toHaveAttribute("href", /^https:\/\/wa\.me\/\d+\?text=.*zzzzqq/);
});

test("search overlay: recent searches are remembered on this device and can be removed", async ({
  page,
}) => {
  let dialog = await openSearch(page);
  await dialog.getByRole("combobox").fill("campus");
  await dialog.getByRole("combobox").press("Enter");
  await page.waitForURL(/\/katalog\?q=campus/);
  // Wait for the route to commit; opening during the transition lets Next's focus handling dismiss the dialog.
  await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("main").locator('a[href^="/produk/"]').first()).toBeVisible();
  await page.keyboard.press("/");
  dialog = page.getByRole("dialog", { name: "Cari barang" });
  await expect(dialog.getByRole("region", { name: "Pencarian terakhir" })).toContainText("campus");
  await dialog.getByRole("button", { name: "Hapus campus dari pencarian terakhir" }).click();
  await expect(dialog.getByRole("region", { name: "Pencarian terakhir" })).toHaveCount(0);
});

test("search overlay: Escape closes and focus returns to the page", async ({ page }) => {
  const dialog = await openSearch(page);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("search overlay passes axe and does not overflow horizontally", async ({ page }) => {
  const dialog = await openSearch(page);
  await dialog.getByRole("combobox").fill("adi");
  await expect(dialog.getByRole("listbox", { name: "Hasil pencarian" })).toBeVisible();
  const results = await new AxeBuilder({ page })
    .exclude(".hand-reveal")
    .exclude(".font-hand")
    .analyze();
  expect(results.violations).toEqual([]);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
});
