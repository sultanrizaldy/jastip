import type { SupabaseClient } from "@supabase/supabase-js";
import type { Bucket, StorageDriver, UploadTarget } from "./types";

/** Driver Supabase Storage. Dipakai dengan klien service role di server atau di skrip. */
export class SupabaseDriver implements StorageDriver {
  readonly name = "supabase" as const;
  constructor(private readonly client: SupabaseClient) {}

  async createUploadTarget(
    bucket: Bucket,
    path: string,
    contentType: string,
  ): Promise<UploadTarget> {
    const { data, error } = await this.client.storage.from(bucket).createSignedUploadUrl(path);
    if (error || !data) throw new Error("Tiket unggah belum bisa dibuat");
    return { driver: "supabase", bucket, path, token: data.token, contentType };
  }

  async put(bucket: Bucket, path: string, data: ArrayBuffer | Uint8Array, contentType: string) {
    const { error } = await this.client.storage
      .from(bucket)
      .upload(path, data, { contentType, upsert: false });
    if (error) throw error;
  }

  async remove(bucket: Bucket, paths: readonly string[]) {
    if (paths.length === 0) return;
    const { error } = await this.client.storage.from(bucket).remove([...paths]);
    if (error) throw error;
  }

  async signedUrl(bucket: Bucket, path: string, expiresInSeconds: number): Promise<string> {
    const { data, error } = await this.client.storage
      .from(bucket)
      .createSignedUrl(path, expiresInSeconds);
    if (error || !data) throw new Error("URL belum bisa dibuat");
    return data.signedUrl;
  }
}
