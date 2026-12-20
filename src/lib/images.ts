/** Pembentuk URL foto dari path Storage. Database menyimpan path, bukan URL. */

export type ImageBucket = "product-images" | "marketing-assets";

export function storageUrl(path: string, bucket: ImageBucket = "product-images"): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) throw new Error("NEXT_PUBLIC_SUPABASE_URL belum diatur");
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/${path.replace(/^\//, "")}`;
}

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
