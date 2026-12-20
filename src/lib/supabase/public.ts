import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "../env";

/**
 * Klien anon tanpa cookie untuk bacaan publik yang di-cache (ISR). RLS tetap berlaku:
 * yang terbaca hanya kolom publik dan produk yang terlihat.
 */
export function createPublicClient() {
  const env = publicEnv();
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
