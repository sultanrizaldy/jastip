import "server-only";
import { fixturesEnabled } from "@/lib/fixtures";
import { fixtureMarketing } from "@/lib/fixtures/marketing";
import { scheduleStatus, type ScheduleStatus } from "@/lib/marketing/schedule";
import { createServerSupabase } from "@/lib/supabase/server";
import { MODULE_FIELDS, MODULE_TABLES, toLocalInput, type ModuleKind } from "./marketing-fields";

export interface AdminModule {
  id: string;
  title: string;
  subtitle: string | null;
  status: ScheduleStatus;
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
  sortOrder: number;
  /** Nilai awal form: kunci kolom (camelCase), tanggal sebagai input datetime-local. */
  values: Record<string, string | boolean>;
}

const TITLE: Record<ModuleKind, [string, string | null]> = {
  announcement: ["text", "linkLabel"],
  hero: ["headline", "template"],
  banner: ["title", "kind"],
  highlight: ["label", "href"],
  bio: ["title", "href"],
};

function toModule(kind: ModuleKind, r: Record<string, unknown>): AdminModule {
  const values: AdminModule["values"] = {};
  for (const f of [...MODULE_FIELDS[kind]]) {
    const v = r[f.key];
    if (f.type === "checkbox") values[f.key] = Boolean(v);
    else if (f.type === "datetime") values[f.key] = toLocalInput((v as string | null) ?? null);
    else values[f.key] = v === null || v === undefined ? "" : String(v);
  }
  if (kind === "hero") {
    const images = (r.images as { path: string }[] | undefined) ?? [];
    for (let i = 0; i < 3; i++) values[`image${i + 1}`] = images[i]?.path ?? "";
  }
  values.isActive = Boolean(r.isActive);
  values.startsAt = toLocalInput((r.startsAt as string | null) ?? null);
  values.endsAt = toLocalInput((r.endsAt as string | null) ?? null);
  const [titleKey, subKey] = TITLE[kind];
  return {
    id: String(r.id),
    title: String(r[titleKey] ?? ""),
    subtitle: subKey && r[subKey] ? String(r[subKey]) : null,
    status: scheduleStatus({
      isActive: Boolean(r.isActive),
      startsAt: (r.startsAt as string | null) ?? null,
      endsAt: (r.endsAt as string | null) ?? null,
    }),
    isActive: Boolean(r.isActive),
    startsAt: (r.startsAt as string | null) ?? null,
    endsAt: (r.endsAt as string | null) ?? null,
    sortOrder: Number(r.sortOrder ?? 0),
    values,
  };
}

/** Camel-case baris database (snake_case) supaya sama dengan bentuk fixture. */
function camel(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row))
    out[k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase())] = v;
  return out;
}

/** Semua modul sejenis untuk admin, termasuk draf dan yang sudah selesai (RLS admin membaca semuanya). */
export async function listAdminModules(kind: ModuleKind): Promise<AdminModule[]> {
  if (fixturesEnabled()) {
    const m = fixtureMarketing();
    const rows = (kind === "announcement"
      ? [...m.announcements, ...m.bio.announcements]
      : kind === "hero"
        ? m.hero
        : kind === "banner"
          ? m.banners
          : kind === "highlight"
            ? m.highlights
            : m.bio.links) as unknown as Record<string, unknown>[];
    return rows.map((r) => toModule(kind, r)).sort((a, b) => a.sortOrder - b.sortOrder);
  }
  const { data, error } = await (
    await createServerSupabase()
  )
    .from(MODULE_TABLES[kind])
    .select("*")
    .order("sort_order")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((r) => toModule(kind, camel(r as Record<string, unknown>)));
}
