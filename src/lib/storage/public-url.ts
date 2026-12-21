import type { Bucket } from "./types";

/**
 * URL publik sebuah objek. Database menyimpan path saja, jadi pindah penyimpanan tidak mengubah skema.
 * Dengan `NEXT_PUBLIC_STORAGE_BASE_URL` (mis. domain publik R2) URL-nya `<base>/<bucket>/<path>`;
 * tanpa itu dipakai URL publik Supabase Storage.
 */
export function storageUrl(path: string, bucket: Bucket = "product-images"): string {
  const clean = path.replace(/^\//, "");
  const cdn = process.env.NEXT_PUBLIC_STORAGE_BASE_URL;
  if (cdn) return `${cdn.replace(/\/$/, "")}/${bucket}/${clean}`;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) throw new Error("NEXT_PUBLIC_SUPABASE_URL belum diatur");
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/${clean}`;
}
