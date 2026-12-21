import { createBrowserSupabase } from "../supabase/browser";
import type { UploadTarget } from "./types";

/** Menaruh file ke tiket unggah dari server. Melempar galat dengan pesan yang bisa ditampilkan. */
export async function uploadToTarget(target: UploadTarget, blob: Blob): Promise<void> {
  if (target.driver === "supabase") {
    const { error } = await createBrowserSupabase()
      .storage.from(target.bucket)
      .uploadToSignedUrl(target.path, target.token, blob, { contentType: target.contentType });
    if (error) throw new Error("Unggahan gagal. Coba lagi.");
    return;
  }
  const res = await fetch(target.url, {
    method: "PUT",
    headers: { "Content-Type": target.contentType },
    body: blob,
  });
  if (!res.ok) throw new Error("Unggahan gagal. Coba lagi.");
}
