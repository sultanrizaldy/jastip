"use client";

/**
 * Mengecilkan foto di klien sebelum diunggah (ADMIN 6.2): sisi terpanjang maksimal 1600 px, WebP kualitas 0.82.
 * Foto dari kamera HP bisa 5-10 MB; ini menjaga unggahan cepat di jaringan toko.
 */
export async function compressImage(
  file: File,
  maxSide = 1600,
): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.82),
  );
  if (!blob) throw new Error("Foto tidak bisa diproses di perangkat ini.");
  return { blob, width, height };
}
