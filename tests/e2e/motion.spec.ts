import { expect, test } from "@playwright/test";

// DESIGN 6: gerak harus terjadi (bukan sekadar ada di CSS) dan harus tenang saat reduced motion.

const animName = (loc: import("@playwright/test").Locator) =>
  loc.evaluate((el) => getComputedStyle(el).animationName);

test("heart pops for people who accept motion", async ({ page }) => {
  await page.goto("/katalog");
  // Setelah diklik labelnya berubah, jadi pegang tombol lewat kartunya, bukan lewat nama.
  const heart = page
    .locator("article")
    .first()
    .getByRole("button", { name: /Save |dari Saved/ });
  await heart.click();
  const icon = heart.locator("span").first();
  await expect(icon).toHaveClass(/pop/);
  expect(await animName(icon)).toBe("pop");
});

test("Add to Titipan confirms on the button itself and then settles back", async ({ page }) => {
  await page.goto("/produk/adidas-campus-00s");
  await page.getByRole("button", { name: "38", exact: true }).click();
  const add = page.getByRole("button", { name: /Add to Titipan|Added/ });
  await add.click();
  await expect(add).toContainText("Added");
  await expect(add).toContainText("Add to Titipan", { timeout: 3000 });
});

test("drawer slides out on close instead of vanishing", async ({ page }) => {
  await page.goto("/katalog");
  await page
    .getByRole("button", { name: /Titipan/ })
    .first()
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await page.getByRole("button", { name: "Tutup" }).click();
  // Selama keluar, dialog masih ada dengan data-state=closed dan animasi keluar berjalan.
  await expect(dialog).toHaveAttribute("data-state", "closed");
  expect(await animName(dialog)).toMatch(/sheet-out/);
  await expect(dialog).toHaveCount(0);
});

test("toast fades out before it is removed", async ({ page }) => {
  await page.goto("/katalog");
  await page
    .getByRole("button", { name: /^Save / })
    .first()
    .click();
  const toast = page.getByText("Disimpan ke Tersimpan");
  await expect(toast).toBeVisible();
  const box = toast.locator("xpath=..");
  // The fade lasts 200 ms, so poll fast enough to see it.
  await expect.poll(() => animName(box), { timeout: 5000, intervals: [50] }).toBe("toast-out");
  await expect(toast).toHaveCount(0);
});

test("catalog photo morphs into the product page (shared element)", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __vt: number; __names: string[] };
    w.__vt = 0;
    w.__names = [];
    const orig = document.startViewTransition?.bind(document);
    if (orig) {
      document.startViewTransition = ((arg: unknown) => {
        w.__vt++;
        const t = orig(arg as never);
        t.ready
          .then(() => {
            for (const a of document.getAnimations()) {
              const p = (a.effect as KeyframeEffect | null)?.pseudoElement ?? "";
              if (p.startsWith("::view-transition-group(product-")) w.__names.push(p);
            }
          })
          .catch(() => {});
        return t;
      }) as typeof document.startViewTransition;
    }
  });
  await page.goto("/katalog");
  await page.locator("article").first().locator('a[href^="/produk/"]').last().click();
  await expect(page).toHaveURL(/\/produk\//);
  const { vt, names } = await page.evaluate(() => {
    const w = window as unknown as { __vt: number; __names: string[] };
    return { vt: w.__vt, names: w.__names };
  });
  expect(vt).toBeGreaterThan(0);
  expect(names.length).toBeGreaterThan(0);
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("drawer fades in 160 ms instead of sliding", async ({ page }) => {
    await page.goto("/katalog");
    await page
      .getByRole("button", { name: /Titipan/ })
      .first()
      .click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    expect(await animName(dialog)).toBe("fade-in");
    expect(await dialog.evaluate((el) => getComputedStyle(el).animationDuration)).toBe("0.16s");
  });

  test("heart and cards do not move", async ({ page }) => {
    await page.goto("/katalog");
    const card = page.locator("article").first();
    await card.hover();
    await page.waitForTimeout(350);
    expect(await card.evaluate((el) => getComputedStyle(el).transform)).toBe("none");
  });
});
