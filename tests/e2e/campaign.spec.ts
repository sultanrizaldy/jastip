import { expect, test } from "@playwright/test";

test("/go/{code} redirects with UTM attached, unknown codes go home", async ({ request }) => {
  const res = await request.get("/go/igbio", { maxRedirects: 0 });
  expect(res.status()).toBe(302);
  const loc = new URL(res.headers()["location"]!);
  expect(loc.pathname).toBe("/bio");
  expect(loc.searchParams.get("utm_source")).toBe("instagram");
  expect(loc.searchParams.get("utm_medium")).toBe("bio");
  expect(loc.searchParams.get("utm_campaign")).toBe("evergreen");

  const unknown = await request.get("/go/nope", { maxRedirects: 0 });
  expect(unknown.status()).toBe(302);
  expect(new URL(unknown.headers()["location"]!).pathname).toBe("/");
  const bad = await request.get("/go/NOT_VALID!", { maxRedirects: 0 });
  expect(new URL(bad.headers()["location"]!).pathname).toBe("/");
});

test("/api/event validates input and never echoes details", async ({ request }) => {
  const ua = { "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Mobile Safari" };
  const ok = await request.post("/api/event", {
    headers: ua,
    data: { type: "wa_click", path: "/produk/x?phone=0812", meta: { kind: "titipan" } },
  });
  expect(ok.status()).toBe(204);
  const bad = await request.post("/api/event", {
    headers: ua,
    data: { type: "order_submit", path: "/" },
  });
  expect(bad.status()).toBe(400);
  const notJson = await request.post("/api/event", { headers: ua, data: "nope" });
  expect(notJson.status()).toBe(400);
  const big = await request.post("/api/event", {
    headers: { ...ua, "content-type": "application/json" },
    data: JSON.stringify({ type: "page_view", path: "/", meta: { id: "x".repeat(2000) } }),
  });
  expect(big.status()).toBe(413);
  const bot = await request.post("/api/event", {
    headers: { "user-agent": "Googlebot/2.1" },
    data: { type: "page_view", path: "/" },
  });
  expect(bot.status()).toBe(204);
});

test("robots keeps short links and the event endpoint out of search", async ({ request }) => {
  const txt = await (await request.get("/robots.txt")).text();
  expect(txt).toContain("Disallow: /go");
  expect(txt).toContain("Disallow: /api");
});
