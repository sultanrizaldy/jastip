import "server-only";
import { redirect } from "next/navigation";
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
 * Sesi admin dari cookie Supabase. Hanya user yang ada di tabel `admins` dan aktif yang lolos
 * (docs/SECURITY.md). Mode contoh (`JASTIP_FIXTURES=1`) memberi sesi owner palsu untuk pengembangan;
 * mode itu ditolak di produksi Vercel oleh `fixturesEnabled()`.
 */
export async function getAdminSession(): Promise<AdminSession | null> {
  if (fixturesEnabled()) {
    return { userId: "dev", email: "dev@contoh.local", displayName: "Admin contoh", role: "owner" };
  }
  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data: row } = await supabase
    .from("admins")
    .select("display_name, role, is_active")
    .eq("user_id", auth.user.id)
    .maybeSingle();
  if (!row?.is_active) return null;
  return {
    userId: auth.user.id,
    email: auth.user.email ?? "",
    displayName: row.display_name,
    role: row.role as AdminRole,
  };
}

/** Untuk halaman dan server action admin: tanpa sesi sah berarti diarahkan ke layar masuk. */
export async function requireAdmin(
  allowed: AdminRole[] = ["owner", "editor"],
): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) redirect("/admin/masuk");
  if (!allowed.includes(session.role)) redirect("/admin/tanpa-akses");
  return session;
}
