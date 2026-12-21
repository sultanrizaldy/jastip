import type { Bucket } from "@/lib/storage/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MODULE_DIR = /^[a-z][a-z0-9_-]{1,30}$/;

export type UploadRequest =
  { kind: "product"; productId: string } | { kind: "marketing"; module: string };

/**
 * Path dan bucket ditentukan di sini, bukan oleh klien. Hanya pemilik dan editor; foto sudah
 * dikecilkan jadi WebP di perangkat, jadi tipe lain ditolak.
 */
export function planUpload(req: UploadRequest): { bucket: Bucket; dir: string } | null {
  if (req.kind === "product")
    return UUID.test(req.productId) ? { bucket: "product-images", dir: req.productId } : null;
  return MODULE_DIR.test(req.module) ? { bucket: "marketing-assets", dir: req.module } : null;
}
