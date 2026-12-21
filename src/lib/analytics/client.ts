/**
 * Pelacak event anonim di sisi klien (docs/ANALYTICS.md 5 dan 6). Kecil dan tanpa dependensi.
 * Tanpa cookie: UTM disimpan di sessionStorage selama 30 menit tidak aktif. Yang dikirim hanya path
 * (tanpa query), UTM, tipe event, dan meta kecil. Pengunjung dengan Do Not Track atau Global Privacy
 * Control hanya mengirim `page_view` tanpa sumber rinci.
 */
export type ClientEventType =
  | "page_view"
  | "product_view"
  | "wa_click"
  | "share"
  | "bio_click"
  | "search"
  | "banner_click"
  | "follow_click";

export interface Utm {
  source?: string;
  medium?: string;
  campaign?: string;
  content?: string;
}

const KEY = "jp:utm";
const IDLE_MS = 30 * 60_000;
const ok = (v: string | null, re: RegExp) =>
  v && re.test(v.toLowerCase()) ? v.toLowerCase() : undefined;

/** Membaca parameter `utm_*` dari query string; nilai yang tidak sesuai aturan dibuang. */
export function parseUtm(search: string): Utm {
  const q = new URLSearchParams(search);
  const out: Utm = {
    source: ok(q.get("utm_source"), /^[a-z0-9_-]{1,40}$/),
    medium: ok(q.get("utm_medium"), /^[a-z0-9_-]{1,40}$/),
    campaign: ok(q.get("utm_campaign"), /^[a-z0-9-]{1,60}$/),
    content: ok(q.get("utm_content"), /^[a-z0-9_-]{1,60}$/),
  };
  for (const k of Object.keys(out) as (keyof Utm)[]) if (!out[k]) delete out[k];
  return out;
}

/** Menentukan UTM sesi: yang baru menimpa, kalau tidak yang tersimpan dipakai selama belum 30 menit menganggur. */
export function resolveSessionUtm(
  fresh: Utm,
  stored: { utm: Utm; t: number } | null,
  now: number,
): { utm: Utm; t: number } {
  if (Object.keys(fresh).length > 0) return { utm: fresh, t: now };
  if (stored && now - stored.t < IDLE_MS) return { utm: stored.utm, t: now };
  return { utm: {}, t: now };
}

function sessionUtm(): Utm {
  try {
    const raw = sessionStorage.getItem(KEY);
    const next = resolveSessionUtm(
      parseUtm(location.search),
      raw ? (JSON.parse(raw) as { utm: Utm; t: number }) : null,
      Date.now(),
    );
    sessionStorage.setItem(KEY, JSON.stringify(next));
    return next.utm;
  } catch {
    return parseUtm(location.search);
  }
}

const limited = () =>
  navigator.doNotTrack === "1" ||
  (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;

/** Meta hanya angka, boolean, atau teks pendek; sisanya dibuang di server juga. */
export type Meta = Record<string, string | number | boolean>;

export function track(type: ClientEventType, meta?: Meta, productId?: string): void {
  if (typeof window === "undefined") return;
  if (limited() && type !== "page_view") return;
  const body = JSON.stringify({
    type,
    path: location.pathname,
    ...(productId ? { productId } : {}),
    ...(limited() ? {} : sessionUtm()),
    ...(meta ? { meta } : {}),
  });
  try {
    if (navigator.sendBeacon?.("/api/event", new Blob([body], { type: "application/json" })))
      return;
  } catch {
    /* jatuh ke fetch */
  }
  void fetch("/api/event", { method: "POST", body, keepalive: true }).catch(() => undefined);
}

/** UTM sesi saat ini, untuk dicatat di pesanan. Hanya sumber, medium, dan kampanye. */
export const currentUtm = (): Utm => sessionUtm();
