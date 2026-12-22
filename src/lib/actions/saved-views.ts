"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/session";
import { fixturesEnabled } from "@/lib/fixtures";
import { adminFiltersSchema } from "@/lib/schemas/admin-filters";
import { createServerSupabase } from "@/lib/supabase/server";
import { fail, type ActionResult } from "./result";
import { done } from "./done";

const MAX_VIEWS = 12;
const nameSchema = z
  .string()
  .trim()
  .min(1, "Beri nama tampilannya.")
  .max(40, "Maksimal 40 karakter.");

/** Menyimpan filter daftar produk yang sedang aktif sebagai tampilan bernama. */
export async function saveView(name: unknown, filters: unknown): Promise<ActionResult> {
  await requireAdmin(["owner", "editor"]);
  const n = nameSchema.safeParse(name);
  if (!n.success) return fail(n.error.issues[0]!.message);
  // Hanya filter, bukan halaman: tampilan selalu dibuka dari halaman pertama.
  const f = adminFiltersSchema.omit({ page: true }).safeParse(filters);
  if (!f.success) return fail("Filter tidak valid.");
  if (fixturesEnabled())
    return fail("Mode contoh: perubahan tidak disimpan. Hubungkan Supabase untuk menyimpan.");

  const db = await createServerSupabase();
  const { count } = await db
    .from("admin_saved_views")
    .select("id", { count: "exact", head: true })
    .eq("scope", "products");
  if ((count ?? 0) >= MAX_VIEWS)
    return fail(`Maksimal ${MAX_VIEWS} tampilan. Hapus yang lama dulu.`);

  const { error } = await db
    .from("admin_saved_views")
    .insert({ scope: "products", name: n.data, filters: f.data, sort_order: count ?? 0 });
  if (error) return fail("Belum bisa menyimpan. Coba lagi sebentar.");
  revalidatePath("/admin/produk");
  return done();
}

export async function deleteView(id: unknown): Promise<ActionResult> {
  await requireAdmin(["owner", "editor"]);
  const parsed = z.uuid().safeParse(id);
  if (!parsed.success) return fail("Tampilan tidak dikenal.");
  if (fixturesEnabled())
    return fail("Mode contoh: perubahan tidak disimpan. Hubungkan Supabase untuk menyimpan.");
  const db = await createServerSupabase();
  const { error } = await db.from("admin_saved_views").delete().eq("id", parsed.data);
  if (error) return fail("Belum bisa menghapus. Coba lagi sebentar.");
  revalidatePath("/admin/produk");
  return done();
}
