"use server";

import { revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin/session";
import {
  MODULE_LABELS,
  MODULE_LIMITS,
  MODULE_TABLES,
  fromLocalInput,
  isModuleKind,
  moduleSchema,
  snake,
  type ModuleKind,
} from "@/lib/admin/marketing-fields";
import { fixturesEnabled } from "@/lib/fixtures";
import { TAGS } from "@/lib/queries/cache";
import { createServerSupabase } from "@/lib/supabase/server";
import { fail, type ActionResult } from "./result";
import { done } from "./done";

const SAMPLE_MODE = "Mode contoh: perubahan tidak disimpan. Hubungkan Supabase untuk menyimpan.";

function dbMessage(error: { code?: string; message: string }): string {
  if (error.code === "42501") return "Kamu tidak punya izin untuk perubahan ini.";
  if (error.code === "23514") return "Ada isian yang melewati batas atau tidak lengkap. Cek lagi.";
  return "Belum bisa menyimpan. Coba lagi sebentar.";
}

const bust = () => revalidateTag(TAGS.marketing, "max");

/** Mengubah nilai form menjadi baris database. Tanggal lokal Jakarta menjadi ISO UTC. */
function toRow(kind: ModuleKind, data: Record<string, unknown>): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) {
    if (/^image[123]$/.test(k)) continue;
    if (k === "startsAt" || k === "endsAt" || k === "countdownTo")
      row[snake(k)] =
        typeof v === "string" ? (v.includes("T") && v.length === 16 ? fromLocalInput(v) : v) : null;
    else if (k === "slot") row.slot = Number(v);
    else row[snake(k)] = v === "" ? null : v;
  }
  if (kind === "hero") {
    row.images = [data.image1, data.image2, data.image3]
      .filter((p): p is string => typeof p === "string" && p.length > 0)
      .map((path) => ({ path, rotate: 0 }));
  }
  return row;
}

async function liveCount(kind: ModuleKind, exceptId: string | null): Promise<number> {
  const db = await createServerSupabase();
  const nowIso = new Date().toISOString();
  let q = db
    .from(MODULE_TABLES[kind])
    .select("id", { count: "exact", head: true })
    .eq("is_active", true)
    .or(`starts_at.is.null,starts_at.lte.${nowIso}`)
    .or(`ends_at.is.null,ends_at.gt.${nowIso}`);
  if (exceptId) q = q.neq("id", exceptId);
  const { count } = await q;
  return count ?? 0;
}

/** Membuat atau memperbarui satu modul marketing. Validasi ulang di server, termasuk batas tayang bersamaan. */
export async function saveModule(
  kind: string,
  id: string | null,
  input: unknown,
): Promise<ActionResult> {
  await requireAdmin(["owner", "editor"]);
  if (!isModuleKind(kind)) return fail("Jenis tidak dikenal.");
  const p = moduleSchema(kind).safeParse(input);
  if (!p.success) return fail(p.error.issues[0]!.message, String(p.error.issues[0]!.path[0]));
  const data = p.data as Record<string, unknown>;
  if (fixturesEnabled()) return fail(SAMPLE_MODE);

  const row = toRow(kind, data);
  const startsAt = row.starts_at as string | null;
  const endsAt = row.ends_at as string | null;
  const liveNow =
    data.isActive === true &&
    (!startsAt || Date.parse(startsAt) <= Date.now()) &&
    (!endsAt || Date.parse(endsAt) > Date.now());
  if (liveNow && (await liveCount(kind, id)) >= MODULE_LIMITS[kind])
    return fail(
      `Sudah ada ${MODULE_LIMITS[kind]} ${MODULE_LABELS[kind].singular} yang tayang. Matikan atau jadwalkan salah satunya dulu.`,
      "isActive",
    );

  const db = await createServerSupabase();
  const { error } = id
    ? await db.from(MODULE_TABLES[kind]).update(row).eq("id", id)
    : await db.from(MODULE_TABLES[kind]).insert(row);
  if (error) return fail(dbMessage(error));
  bust();
  return done();
}

/** Menayangkan atau menghentikan satu modul dengan satu ketukan. */
export async function toggleModule(
  kind: string,
  id: string,
  active: boolean,
): Promise<ActionResult> {
  await requireAdmin(["owner", "editor"]);
  if (!isModuleKind(kind)) return fail("Jenis tidak dikenal.");
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  if (active && (await liveCount(kind, id)) >= MODULE_LIMITS[kind])
    return fail(
      `Sudah ada ${MODULE_LIMITS[kind]} ${MODULE_LABELS[kind].singular} yang tayang. Matikan salah satunya dulu.`,
    );
  const { error } = await (
    await createServerSupabase()
  )
    .from(MODULE_TABLES[kind])
    .update({ is_active: active })
    .eq("id", id);
  if (error) return fail(dbMessage(error));
  bust();
  return done();
}

/** Menukar urutan dengan tetangganya. Urutan disimpan sebagai angka berurutan. */
export async function moveModule(
  kind: string,
  id: string,
  direction: "up" | "down",
): Promise<ActionResult> {
  await requireAdmin(["owner", "editor"]);
  if (!isModuleKind(kind)) return fail("Jenis tidak dikenal.");
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const db = await createServerSupabase();
  const { data, error } = await db
    .from(MODULE_TABLES[kind])
    .select("id")
    .order("sort_order")
    .order("created_at", { ascending: false });
  if (error) return fail(dbMessage(error));
  const ids = (data ?? []).map((r) => r.id as string);
  const i = ids.indexOf(id);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= ids.length) return done();
  [ids[i], ids[j]] = [ids[j]!, ids[i]!];
  const results = await Promise.all(
    ids.map((x, n) => db.from(MODULE_TABLES[kind]).update({ sort_order: n }).eq("id", x)),
  );
  if (results.some((r) => r.error)) return fail(dbMessage(results.find((r) => r.error)!.error!));
  bust();
  return done();
}

export async function deleteModule(kind: string, id: string): Promise<ActionResult> {
  await requireAdmin(["owner", "editor"]);
  if (!isModuleKind(kind)) return fail("Jenis tidak dikenal.");
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const { error } = await (
    await createServerSupabase()
  )
    .from(MODULE_TABLES[kind])
    .delete()
    .eq("id", id);
  if (error) return fail(dbMessage(error));
  bust();
  return done();
}
