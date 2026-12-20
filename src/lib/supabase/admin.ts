import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "../env";

/**
 * Klien service role: melewati RLS. HANYA di server dan skrip. Jangan diimpor dari komponen klien;
 * `server-only` membuat build gagal bila itu terjadi.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY belum diatur");
  return createClient(publicEnv().NEXT_PUBLIC_SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
