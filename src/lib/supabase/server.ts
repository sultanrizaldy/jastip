import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { publicEnv } from "../env";

/** Klien dengan sesi admin (cookie). Hanya untuk Server Component, server action, dan route handler. */
export async function createServerSupabase() {
  const env = publicEnv();
  const store = await cookies();
  return createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (all) => {
        try {
          for (const { name, value, options } of all) store.set(name, value, options);
        } catch {
          // Dipanggil dari Server Component: penyegaran sesi dilakukan middleware.
        }
      },
    },
  });
}
