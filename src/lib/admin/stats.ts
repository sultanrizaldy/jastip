/**
 * Agregasi dashboard dari baris `daily_stats` (ANALYTICS 8). Murni: tidak membaca basis data.
 * Sesi dijumlahkan per hari, jadi orang yang sama di hari berbeda dihitung dua kali. Itu disengaja
 * (session_hash berubah tiap hari) dan dijelaskan di layar.
 */
export interface StatRow {
  day: string; // YYYY-MM-DD, WIB
  type: string;
  source: string;
  medium: string;
  campaign: string;
  productId: string | null;
  count: number;
  uniqueSessions: number;
}

export interface Channel {
  source: string;
  medium: string;
  wa7: number;
  wa30: number;
}
export interface Campaign {
  campaign: string;
  waClicks: number;
  views: number;
}
export interface Popular {
  productId: string;
  score: number;
  views: number;
  wa: number;
}
export interface Summary {
  wa7: number;
  wa30: number;
  sessions7: number;
  sessions30: number;
  waRate30: number | null;
  channels: Channel[];
  campaigns: Campaign[];
  popular7: Popular[];
  popular30: Popular[];
}

const DAY = 86_400_000;
/** Skor minat (ANALYTICS 8): lihat produk + 5 x klik WhatsApp. */
export const scoreOf = (views: number, wa: number) => views + 5 * wa;
export const labelOf = (v: string, fallback: string) => (v === "" ? fallback : v);

function popular(rows: StatRow[]): Popular[] {
  const by = new Map<string, { views: number; wa: number }>();
  for (const r of rows) {
    if (!r.productId || (r.type !== "product_view" && r.type !== "wa_click")) continue;
    const cur = by.get(r.productId) ?? { views: 0, wa: 0 };
    if (r.type === "product_view") cur.views += r.count;
    else cur.wa += r.count;
    by.set(r.productId, cur);
  }
  return [...by.entries()]
    .map(([productId, v]) => ({ productId, ...v, score: scoreOf(v.views, v.wa) }))
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score || b.wa - a.wa)
    .slice(0, 10);
}

export function summarize(rows: StatRow[], today: string): Summary {
  const t = Date.parse(`${today}T00:00:00Z`);
  const age = (day: string) => Math.round((t - Date.parse(`${day}T00:00:00Z`)) / DAY);
  // Jendela 7 hari = hari ini dan 6 hari sebelumnya; 30 hari serupa.
  const in7 = rows.filter((r) => age(r.day) >= 0 && age(r.day) < 7);
  const in30 = rows.filter((r) => age(r.day) >= 0 && age(r.day) < 30);
  const sum = (rs: StatRow[], type: string, f: "count" | "uniqueSessions" = "count") =>
    rs.filter((r) => r.type === type).reduce((n, r) => n + r[f], 0);

  const wa7 = sum(in7, "wa_click");
  const wa30 = sum(in30, "wa_click");
  const sessions7 = sum(in7, "page_view", "uniqueSessions");
  const sessions30 = sum(in30, "page_view", "uniqueSessions");

  const ch = new Map<string, Channel>();
  for (const r of in30) {
    if (r.type !== "wa_click") continue;
    const key = `${r.source}|${r.medium}`;
    const cur = ch.get(key) ?? { source: r.source, medium: r.medium, wa7: 0, wa30: 0 };
    cur.wa30 += r.count;
    if (age(r.day) < 7) cur.wa7 += r.count;
    ch.set(key, cur);
  }
  const camp = new Map<string, Campaign>();
  for (const r of in30) {
    if (r.campaign === "") continue;
    const cur = camp.get(r.campaign) ?? { campaign: r.campaign, waClicks: 0, views: 0 };
    if (r.type === "wa_click") cur.waClicks += r.count;
    if (r.type === "page_view") cur.views += r.count;
    camp.set(r.campaign, cur);
  }
  return {
    wa7,
    wa30,
    sessions7,
    sessions30,
    waRate30: sessions30 > 0 ? wa30 / sessions30 : null,
    channels: [...ch.values()].sort((a, b) => b.wa30 - a.wa30),
    campaigns: [...camp.values()].sort((a, b) => b.waClicks - a.waClicks || b.views - a.views),
    popular7: popular(in7),
    popular30: popular(in30),
  };
}

export interface ModuleClick {
  module: string;
  id: string;
  clicks: number;
}

/** Klik modul marketing dari meta event `banner_click` dan `bio_click`. */
export function moduleClicks(
  events: { type: string; meta: Record<string, unknown> | null }[],
): ModuleClick[] {
  const by = new Map<string, ModuleClick>();
  for (const e of events) {
    const m = e.meta ?? {};
    const mod = e.type === "bio_click" ? "bio" : String(m.module ?? "");
    const id = String(e.type === "bio_click" ? (m.link_id ?? "") : (m.id ?? ""));
    if (!mod || !id) continue;
    const key = `${mod}:${id}`;
    const cur = by.get(key) ?? { module: mod, id, clicks: 0 };
    cur.clicks += 1;
    by.set(key, cur);
  }
  return [...by.values()].sort((a, b) => b.clicks - a.clicks).slice(0, 12);
}
