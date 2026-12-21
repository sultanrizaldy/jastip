import "server-only";
import { createAdminClient } from "../supabase/admin";
import { createStorage } from "./factory";
import type { StorageDriver } from "./types";

export type { Bucket, StorageDriver, UploadTarget } from "./types";
export { storageUrl } from "./public-url";

let cached: StorageDriver | null = null;

/** Driver penyimpanan untuk kode server. Satu-satunya pintu ke file; jangan panggil `.storage` langsung. */
export function getStorage(): StorageDriver {
  cached ??= createStorage(createAdminClient);
  return cached;
}
