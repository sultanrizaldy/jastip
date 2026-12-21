import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { fixturesEnabled } from "@/lib/fixtures";
import { createServerSupabase } from "@/lib/supabase/server";

export type AdminRole = "owner" | "editor" | "cashier";

export interface AdminSession {
  userId: string;
  email: string;
  displayName: string;
  role: AdminRole;
}

/**
 * Sesi admin dari cookie Supabase. Dibungkus `cache`: layout dan halaman yang sama-sama meminta sesi hanya
 * menjalankannya sekali per permintaan. Hanya user yang ada di tabel `admins` dan aktif yang lolos
 * (docs/SECURITY.md). Mode contoh (`JASTIP_FIXTURES=1`) memberi sesi owner palsu untuk pengembangan;
 * mode itu ditolak di produksi Vercel oleh `fixturesEnabled()`.
 */
export const getAdminSession = cache(async (): Promise<AdminSession | null> => {
  if (fixturesEnabled()) {
    return { userId: "dev", email: "dev@contoh.local", displayName: "Admin contoh", role: "owner" };
  }
  const supabase = await createServerSupabase();
  // getClaims memverifikasi tanda tangan JWT secara lokal bila proyek memakai kunci asimetris, jadi tanpa
  // perjalanan ke server Auth di tiap halaman. Pada proyek berkunci HS256 ia jatuh ke getUser() sendiri.
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims.sub;
  if (!userId) return null;
  const { data: row } = await supabase
    .from("admins")
    .select("display_name, role, is_active")
    .eq("user_id", userId)
    .maybeSingle();
  if (!row?.is_active) return null;
  return {
    userId,
    email: typeof auth.claims.email === "string" ? auth.claims.email : "",
    displayName: row.display_name,
    role: row.role as AdminRole,
  };
});

/** Untuk halaman dan server action admin: tanpa sesi sah berarti diarahkan ke layar masuk. */
export async function requireAdmin(
  allowed: AdminRole[] = ["owner", "editor"],
): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) redirect("/admin/masuk");
  if (!allowed.includes(session.role)) redirect("/admin/tanpa-akses");
  return session;
}
