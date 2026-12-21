/** Bucket logis. `payment-proofs` selalu privat; dua lainnya dilayani publik. */
export type Bucket = "product-images" | "marketing-assets" | "payment-proofs";
export const PRIVATE_BUCKETS: readonly Bucket[] = ["payment-proofs"];
export const isPrivateBucket = (b: Bucket): boolean => PRIVATE_BUCKETS.includes(b);

export type StorageDriverName = "supabase" | "s3";

/**
 * Tiket unggah sekali pakai yang dibuat server setelah memeriksa peran admin. Klien hanya menaruh
 * file ke tiket ini; kunci penyimpanan tidak pernah sampai ke klien.
 */
export type UploadTarget =
  | { driver: "supabase"; bucket: Bucket; path: string; token: string; contentType: string }
  | { driver: "s3"; bucket: Bucket; path: string; url: string; contentType: string };

export interface StorageDriver {
  readonly name: StorageDriverName;
  /** Tiket untuk unggah langsung dari browser. Path dibuat oleh server, bukan oleh klien. */
  createUploadTarget(bucket: Bucket, path: string, contentType: string): Promise<UploadTarget>;
  /** Unggah dari server (bukti bayar pembeli, skrip impor). Melempar galat bila gagal. */
  put(
    bucket: Bucket,
    path: string,
    data: ArrayBuffer | Uint8Array,
    contentType: string,
  ): Promise<void>;
  /** Hapus objek. Path yang tidak ada tidak dianggap galat. */
  remove(bucket: Bucket, paths: readonly string[]): Promise<void>;
  /** URL baca sementara untuk objek privat. */
  signedUrl(bucket: Bucket, path: string, expiresInSeconds: number): Promise<string>;
}
