import { z } from "zod";
import { RateLimiter } from "@/lib/analytics/event";
import { requestFacts } from "@/lib/analytics/record";
import { getProductsByIds } from "@/lib/queries/products";

export const runtime = "nodejs";

const limiter = new RateLimiter(60, 60_000);
const idsSchema = z.array(z.uuid()).max(60);

/**
 * Kartu produk untuk daftar id dari perangkat pembeli (Tersimpan, terakhir dilihat).
 * Harga selalu terkini dari database. Id yang tidak tayang lagi tidak dikembalikan.
 */
export async function GET(req: Request) {
  const facts = requestFacts(req.headers);
  if (!limiter.allow(`${facts.ip}|products`)) {
    return Response.json({ error: "rate_limited" }, { status: 429 });
  }
  const raw = new URL(req.url).searchParams.get("ids") ?? "";
  const parsed = idsSchema.safeParse(raw ? raw.split(",") : []);
  if (!parsed.success) return Response.json({ error: "bad_ids" }, { status: 400 });
  const items = await getProductsByIds(parsed.data);
  const order = new Map(parsed.data.map((id, i) => [id, i]));
  items.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  return Response.json({ items }, { headers: { "Cache-Control": "private, no-store" } });
}
