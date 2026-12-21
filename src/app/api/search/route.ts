import { RateLimiter } from "@/lib/analytics/event";
import { requestFacts } from "@/lib/analytics/record";
import { searchEmpty, searchOverlay } from "@/lib/queries/search";
import { getPublicSettings } from "@/lib/queries/settings";
import { SEARCH_MAX_CHARS } from "@/lib/search";
import { buildWaUrl } from "@/lib/whatsapp";

export const runtime = "nodejs";

const limiter = new RateLimiter(90, 60_000);
const CACHE = "public, s-maxage=30, stale-while-revalidate=60";

/** Data untuk overlay pencarian. Publik dan tanpa data pribadi; kata kunci tidak dicatat. */
export async function GET(req: Request) {
  const facts = requestFacts(req.headers);
  if (!limiter.allow(`${facts.ip}|search`)) {
    return Response.json({ error: "rate_limited" }, { status: 429 });
  }
  const raw = new URL(req.url).searchParams.get("q") ?? "";
  if (raw.length > SEARCH_MAX_CHARS * 2) {
    return Response.json({ error: "too_long" }, { status: 400 });
  }

  if (!raw.trim()) {
    const empty = await searchEmpty();
    return Response.json(empty, { headers: { "Cache-Control": CACHE } });
  }

  const [result, settings] = await Promise.all([searchOverlay(raw), getPublicSettings()]);
  const waUrl = buildWaUrl(
    settings.whatsapp.number,
    `Halo admin, aku cari ${result.q || raw.trim().slice(0, SEARCH_MAX_CHARS)}`,
  );
  return Response.json({ ...result, waUrl }, { headers: { "Cache-Control": CACHE } });
}
