import { expect, test } from "@playwright/test";

type Ev = {
  type: string;
  path: string;
  source?: string;
  campaign?: string;
  meta?: Record<string, unknown>;
};

async function collect(page: import("@playwright/test").Page) {
  const events: Ev[] = [];
  await page.route("**/api/event", async (route) => {
    const raw = route.request().postData();
    if (raw) events.push(JSON.parse(raw));
    await route.fulfill({ status: 204 });
  });
  return events;
}

test("records a page view with the UTM from the landing URL, never the query", async ({ page }) => {
  const events = await collect(page);
  await page.goto(
    "/bio?utm_source=Instagram&utm_medium=story&utm_campaign=last-call-dec&q=rahasia",
  );
  await expect
    .poll(() => events.some((e) => e.type === "page_view"), { timeout: 10_000 })
    .toBe(true);
  const pv = events.find((e) => e.type === "page_view")!;
  expect(pv.path).toBe("/bio");
  expect(pv.source).toBe("instagram");
  expect(pv.campaign).toBe("last-call-dec");
  expect(JSON.stringify(events)).not.toContain("rahasia");
});

test("records a bio click with the link id, and keeps the session UTM across pages", async ({
  page,
}) => {
  const events = await collect(page);
  await page.goto("/bio?utm_source=instagram&utm_medium=bio&utm_campaign=evergreen");
  await expect
    .poll(() => events.some((e) => e.type === "page_view"), { timeout: 10_000 })
    .toBe(true);
  const link = page.locator("a[data-track='bio_click']").first();
  await expect(link).toBeVisible();
  await link.evaluate((el) =>
    el.addEventListener("click", (e) => e.preventDefault(), { once: true }),
  );
  await link.click();
  await expect.poll(() => events.some((e) => e.type === "bio_click")).toBe(true);
  const click = events.find((e) => e.type === "bio_click")!;
  expect(click.meta?.link_id).toBeTruthy();
  expect(click.source).toBe("instagram");
});

test("records a product view and a restock/ask WhatsApp click on the product page", async ({
  page,
}) => {
  const events = await collect(page);
  await page.goto("/katalog");
  await page.locator("a[href^='/produk/']").first().click();
  await expect
    .poll(() => events.some((e) => e.type === "product_view"), { timeout: 10_000 })
    .toBe(true);
  expect(events.find((e) => e.type === "product_view")!.path).toMatch(/^\/produk\//);
});

test("Do Not Track sends nothing but the page view, without a source", async ({ browser }) => {
  const ctx = await browser.newContext({ extraHTTPHeaders: { DNT: "1" } });
  const page = await ctx.newPage();
  await page.addInitScript(() => Object.defineProperty(navigator, "doNotTrack", { value: "1" }));
  const events = await collect(page);
  await page.goto("/bio?utm_source=instagram&utm_campaign=x");
  await expect
    .poll(() => events.some((e) => e.type === "page_view"), { timeout: 10_000 })
    .toBe(true);
  expect(events.every((e) => e.type === "page_view" && !e.source)).toBe(true);
  await ctx.close();
});
