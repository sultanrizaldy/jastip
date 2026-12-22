"use server";

import { requireAdmin } from "@/lib/admin/session";
import { fixturesEnabled } from "@/lib/fixtures";
import { randomCode, utmLinkInputSchema } from "@/lib/schemas/utm-link";
import { createServerSupabase } from "@/lib/supabase/server";
import { fail, type ActionResult } from "./result";
import { done } from "./done";

const SAMPLE_MODE = "Mode contoh: perubahan tidak disimpan. Hubungkan Supabase untuk menyimpan.";

function dbMessage(error: { code?: string; message: string }): string {
  if (error.code === "23505") return "Kode sudah dipakai tautan lain.";
  if (error.code === "42501") return "Kamu tidak punya izin untuk perubahan ini.";
  if (error.code === "23514") return "Ada isian yang melewati batas. Cek lagi.";
  return "Belum bisa menyimpan. Coba lagi sebentar.";
}

/** Tautan pendek tidak di-cache publik: `/go/{kode}` membacanya langsung, jadi tak ada tag yang perlu dihapus. */
export async function createUtmLink(input: unknown): Promise<ActionResult> {
  const session = await requireAdmin(["owner", "editor"]);
  const p = utmLinkInputSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]!.message, String(p.error.issues[0]!.path[0]));
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const v = p.data;
  const db = await createServerSupabase();
  // Kode otomatis: coba beberapa kali bila bentrok. Kode yang diatur sendiri tidak diulang.
  for (let attempt = 0; attempt < (v.shortCode ? 1 : 5); attempt++) {
    const { error } = await db.from("utm_links").insert({
      name: v.name,
      short_code: v.shortCode ?? randomCode(),
      destination_path: v.destinationPath,
      utm_source: v.utmSource,
      utm_medium: v.utmMedium,
      utm_campaign: v.utmCampaign,
      utm_content: v.utmContent,
      created_by: session.userId,
    });
    if (!error) return done();
    if (error.code !== "23505") return fail(dbMessage(error));
    if (v.shortCode) return fail(dbMessage(error), "shortCode");
  }
  return fail("Belum bisa membuat kode unik. Coba lagi.");
}

export async function deleteUtmLink(id: string): Promise<ActionResult> {
  await requireAdmin(["owner", "editor"]);
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const { error } = await (await createServerSupabase()).from("utm_links").delete().eq("id", id);
  if (error) return fail(dbMessage(error));
  return done();
}
