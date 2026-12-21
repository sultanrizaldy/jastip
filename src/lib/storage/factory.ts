import type { SupabaseClient } from "@supabase/supabase-js";
import { S3Driver, s3ConfigFromEnv } from "./s3";
import { SupabaseDriver } from "./supabase";
import type { StorageDriver } from "./types";

/**
 * Memilih driver dari `STORAGE_DRIVER` (`supabase` bawaan, atau `s3`). `supabase` dipanggil lambat
 * supaya konfigurasi S3 tidak menuntut klien Supabase, dan sebaliknya. Tanpa `server-only` agar skrip
 * impor bisa memakainya; di aplikasi pakai `getStorage()` dari `lib/storage`.
 */
export function createStorage(
  supabase: () => SupabaseClient,
  env: Record<string, string | undefined> = process.env,
): StorageDriver {
  const name = env.STORAGE_DRIVER ?? "supabase";
  if (name === "s3") return new S3Driver(s3ConfigFromEnv(env));
  if (name === "supabase") return new SupabaseDriver(supabase());
  throw new Error(`STORAGE_DRIVER tidak dikenal: ${name}`);
}
