import "server-only";
import { dayWib } from "@/lib/analytics/event";
import { fixturesEnabled } from "@/lib/fixtures";
import { createAdminClient } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import { listAdminModules } from "./marketing";
import { MODULE_KINDS, MODULE_LABELS, type ModuleKind } from "./marketing-fields";
import { summarize, type ModuleClick, type StatRow, type Summary } from "./stats";

export interface NamedModuleClick extends ModuleClick {
  label: string;
}
export interface PopularNamed {
  productId: string;
  name: string;
  score: number;
  views: number;
  wa: number;
}
export interface DashboardStats {
  /** Mode contoh tidak punya basis data, jadi semua kosong dan layar menampilkan keadaan kosong. */
  hasData: boolean;
  summary: Summary;
  popular7: PopularNamed[];
  popular30: PopularNamed[];
  modules: NamedModuleClick[];
  campaignModules: { kind: ModuleKind; label: string; live: number; scheduled: number }[];
}

const EMPTY: Summary = {
  wa7: 0,
  wa30: 0,
  sessions7: 0,
  sessions30: 0,
  waRate30: null,
  channels: [],
  campaigns: [],
  popular7: [],
  popular30: [],
};

/** Modul yang sedang tayang dan yang akan tayang, per jenis. */
async function campaignModules() {
  const names = new Map<string, string>();
  const all = await Promise.all(MODULE_KINDS.map((kind) => listAdminModules(kind)));
  const out: DashboardStats["campaignModules"] = MODULE_KINDS.map((kind, i) => {
    const rows = all[i] ?? [];
    for (const r of rows) names.set(`${kind}:${r.id}`, r.title);
    return {
      kind,
      label: MODULE_LABELS[kind].plural,
      live: rows.filter((r) => r.status === "live").length,
      scheduled: rows.filter((r) => r.status === "scheduled").length,
    };
  });
  return { out, names };
}

/** Klik per modul (banner dan link bio) 30 hari terakhir, dihitung di basis data (12 baris, bukan 20.000 event). */
async function recentModuleClicks(): Promise<ModuleClick[]> {
  const db = await createServerSupabase();
  const { data, error } = await db.rpc("admin_module_clicks", { p_days: 30 });
  if (error) throw error;
  return ((data ?? []) as { module: string; id: string; clicks: number | string }[]).map((r) => ({
    module: r.module,
    id: r.id,
    clicks: Number(r.clicks),
  }));
}

/**
 * Rekap hari ini dan kemarin dihitung ulang saat dashboard dibuka, tapi paling sering sekali per
 * `REFRESH_EVERY_MS` per instance. Dua penulisan di setiap buka dashboard dulu menahan seluruh halaman.
 */
const REFRESH_EVERY_MS = 60_000;
let lastRefresh = 0;
async function refreshRecentStats(today: string) {
  const now = Date.now();
  if (now - lastRefresh < REFRESH_EVERY_MS) return;
  lastRefresh = now;
  try {
    const admin = createAdminClient();
    const yesterday = dayWib(new Date(now - 86_400_000));
    await Promise.all([
      admin.rpc("refresh_daily_stats", { day: yesterday }),
      admin.rpc("refresh_daily_stats", { day: today }),
    ]);
  } catch {
    lastRefresh = 0; // coba lagi pada pembukaan berikutnya; rekap lama tetap dipakai
  }
}

/** Rekap harian: hitung ulang hari ini dan kemarin, baru baca 30 hari, lalu beri nama produk populer. */
async function dailySummary() {
  const today = dayWib();
  await refreshRecentStats(today);

  const db = await createServerSupabase();
  const since = dayWib(new Date(Date.now() - 30 * 86_400_000));
  const stats = await db
    .from("daily_stats")
    .select("day,type,source,medium,campaign,product_id,count,unique_sessions")
    .gte("day", since)
    .limit(20000);
  if (stats.error) throw stats.error;
  const rows: StatRow[] = (stats.data ?? []).map((r) => ({
    day: r.day as string,
    type: r.type as string,
    source: r.source as string,
    medium: r.medium as string,
    campaign: r.campaign as string,
    productId: (r.product_id as string | null) ?? null,
    count: r.count as number,
    uniqueSessions: r.unique_sessions as number,
  }));
  const summary = summarize(rows, today);

  const ids = [...new Set([...summary.popular7, ...summary.popular30].map((p) => p.productId))];
  const nameOf = new Map<string, string>();
  if (ids.length > 0) {
    const prods = await db.from("v_products_public").select("id,name,brand_name").in("id", ids);
    for (const p of prods.data ?? []) nameOf.set(p.id as string, `${p.brand_name} ${p.name}`);
  }
  const named = (list: Summary["popular7"]): PopularNamed[] =>
    list.map((p) => ({ ...p, name: nameOf.get(p.productId) ?? "Produk dihapus" }));
  return {
    hasData: rows.length > 0,
    summary,
    popular7: named(summary.popular7),
    popular30: named(summary.popular30),
  };
}

export async function getDashboardStats(): Promise<DashboardStats> {
  if (fixturesEnabled()) {
    const { out: campaigns } = await campaignModules();
    return {
      hasData: false,
      summary: EMPTY,
      popular7: [],
      popular30: [],
      modules: [],
      campaignModules: campaigns,
    };
  }

  // Tiga cabang yang tidak saling menunggu. Dulu semuanya berurutan (sekitar sembilan perjalanan ke
  // basis data satu per satu); sekarang waktu totalnya mengikuti cabang terlama.
  const [{ out: campaigns, names }, daily, clicks] = await Promise.all([
    campaignModules(),
    dailySummary(),
    recentModuleClicks(),
  ]);
  return {
    ...daily,
    modules: clicks.map((m) => ({
      ...m,
      label: names.get(`${m.module}:${m.id}`) ?? "Modul dihapus",
    })),
    campaignModules: campaigns,
  };
}
