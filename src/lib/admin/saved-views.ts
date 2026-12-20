import "server-only";
import { fixturesEnabled } from "@/lib/fixtures";
import { createServerSupabase } from "@/lib/supabase/server";
import { parseAdminFilters, serializeAdminFilters } from "@/lib/schemas/admin-filters";

export interface SavedView {
  id: string;
  name: string;
  /** Query string siap pakai untuk /admin/produk. */
  query: string;
}

/** Tampilan tersimpan milik admin yang sedang masuk (RLS membatasi ke barisnya sendiri). */
export async function listSavedViews(): Promise<SavedView[]> {
  if (fixturesEnabled()) {
    return [
      { id: "v1", name: "Draf", query: "status=draft" },
      { id: "v2", name: "Tanpa foto", query: "issue=no_photo" },
    ];
  }
  const db = await createServerSupabase();
  const { data, error } = await db
    .from("admin_saved_views")
    .select("id, name, filters")
    .eq("scope", "products")
    .order("sort_order")
    .order("created_at");
  if (error) throw error;
  return (data ?? []).map((v) => ({
    id: v.id,
    name: v.name,
    // Dinormalkan ulang: filter lama yang tidak valid dibuang, bukan merusak halaman.
    query: serializeAdminFilters(
      parseAdminFilters((v.filters ?? {}) as Record<string, string | undefined>),
    ),
  }));
}
