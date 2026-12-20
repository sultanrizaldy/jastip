import { createHash, createHmac } from "node:crypto";
import { z } from "zod";

/** Event bisnis anonim (docs/ANALYTICS.md). Tanpa IP, tanpa nomor, tanpa cookie pelacak. */
export const EVENT_TYPES = [
  "page_view",
  "product_view",
  "wa_click",
  "order_submit",
  "share",
  "bio_click",
  "search",
  "banner_click",
  "follow_click",
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

/** `order_submit` hanya dicatat server saat pesanan dibuat (F3), bukan dari klien. */
const CLIENT_TYPES = EVENT_TYPES.filter((t) => t !== "order_submit");

const slug = (max: number) => z.string().regex(new RegExp(`^[a-z0-9_-]{1,${max}}$`));

/** Kunci meta yang diizinkan. Teks bebas (mis. kata kunci pencarian) tidak pernah diterima. */
const META_KEYS = new Set([
  "kind",
  "target",
  "platform",
  "module",
  "id",
  "link_id",
  "q_len",
  "results",
  "items",
  "via",
]);

const metaValue = z.union([z.string().max(40), z.number().finite(), z.boolean()]);

export const eventInputSchema = z.object({
  type: z.enum(CLIENT_TYPES as [EventType, ...EventType[]]),
  path: z.string().min(1).max(300),
  productId: z.uuid().optional(),
  source: slug(40).optional(),
  medium: slug(40).optional(),
  campaign: z
    .string()
    .regex(/^[a-z0-9-]{1,60}$/)
    .optional(),
  content: slug(60).optional(),
  meta: z.record(z.string(), metaValue).optional(),
});
export type EventInput = z.infer<typeof eventInputSchema>;

/** Hanya path, tanpa query atau fragmen (query bisa memuat data pribadi). Null bila bukan path dalam situs. */
export function sanitizePath(raw: string): string | null {
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return null;
  const p = raw.split(/[?#]/)[0]!;
  return p.length <= 200 && /^\/[\w\-./%]*$/.test(p) ? p : null;
}

export function cleanMeta(meta: EventInput["meta"]): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(meta ?? {})) if (META_KEYS.has(k)) out[k] = v;
  return JSON.stringify(out).length <= 400 ? out : {};
}

const KNOWN_REFERRERS: [RegExp, string][] = [
  [/(^|\.)instagram\.com$/, "instagram"],
  [/(^|\.)tiktok\.com$/, "tiktok"],
  [/(^|\.)(google|bing|duckduckgo)\.[a-z.]+$/, "google"],
  [/(^|\.)(wa\.me|whatsapp\.com)$/, "whatsapp"],
];

/** Hanya host dari referrer; bukan URL lengkap. */
export function referrerHost(referer: string | null): string | null {
  if (!referer) return null;
  try {
    return new URL(referer).hostname.slice(0, 100) || null;
  } catch {
    return null;
  }
}

/** Sumber turunan dari referrer bila tidak ada UTM (ANALYTICS 5.1). */
export function deriveSource(host: string | null): string {
  if (!host) return "direct";
  for (const [re, name] of KNOWN_REFERRERS) if (re.test(host)) return name;
  return "other";
}

export function deviceFromUa(ua: string): "mobile" | "desktop" | "tablet" {
  if (/ipad|tablet|(android(?!.*mobile))/i.test(ua)) return "tablet";
  if (/mobi|iphone|android/i.test(ua)) return "mobile";
  return "desktop";
}

export function isBot(ua: string): boolean {
  return (
    ua.length === 0 ||
    /bot|crawl|spider|slurp|facebookexternalhit|headless|lighthouse|preview/i.test(ua)
  );
}

/**
 * Hash sesi harian dari IP + user agent + garam harian. Tidak bisa dibalik dan berubah tiap hari,
 * jadi tidak bisa melacak orang lintas hari. IP dan user agent sendiri tidak disimpan.
 */
export function sessionHash(ip: string, ua: string, day: string, secret: string): string {
  const daySalt = createHmac("sha256", secret).update(day).digest("hex");
  return createHash("sha256").update(`${daySalt}|${ip}|${ua}`).digest("hex").slice(0, 32);
}

/** Hari dalam WIB (YYYY-MM-DD), sama dengan batas hari di `refresh_daily_stats`. */
export function dayWib(now: Date = new Date()): string {
  return new Date(now.getTime() + 7 * 3_600_000).toISOString().slice(0, 10);
}

/**
 * Pembatas laju sederhana per kunci (jendela geser). Di serverless tiap instans punya memori sendiri,
 * jadi ini batas kasar terhadap lonjakan; Vercel WAF menjadi lapis kedua (SECURITY).
 */
export class RateLimiter {
  private hits = new Map<string, number[]>();
  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}
  allow(key: string, now: number = Date.now()): boolean {
    const recent = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    if (recent.length >= this.limit) {
      this.hits.set(key, recent);
      return false;
    }
    recent.push(now);
    this.hits.set(key, recent);
    if (this.hits.size > 5000) {
      for (const [k, v] of this.hits)
        if (v.every((t) => now - t >= this.windowMs)) this.hits.delete(k);
    }
    return true;
  }
}
