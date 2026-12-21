/** Pembentuk URL foto dari path Storage. Database menyimpan path, bukan URL. */

import type { Bucket } from "./storage/types";
import { storageUrl as buildStorageUrl } from "./storage/public-url";

export type ImageBucket = Exclude<Bucket, "payment-proofs">;

/** URL publik foto. Mengikuti driver penyimpanan yang aktif (lihat `lib/storage/public-url.ts`). */
export const storageUrl = (path: string, bucket: ImageBucket = "product-images"): string =>
  buildStorageUrl(path, bucket);

/** Alt bermakna: pakai alt tertulis, kalau kosong bentuk dari merek + nama + warna. */
export function productAlt(
  p: { brand: string; name: string; color?: string | null },
  alt?: string | null,
): string {
  if (alt?.trim()) return alt.trim();
  return [p.brand, p.name, p.color].filter(Boolean).join(" ");
}

/** `sizes` untuk kartu produk: 2 kolom di mobile, 3 di tablet, 4 di desktop. */
export const CARD_IMAGE_SIZES =
  "(min-width: 1440px) 22vw, (min-width: 1024px) 28vw, (min-width: 768px) 32vw, 48vw";
