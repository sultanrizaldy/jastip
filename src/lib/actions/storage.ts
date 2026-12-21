"use server";

import { requireAdmin } from "@/lib/admin/session";
import { fixturesEnabled } from "@/lib/fixtures";
import { getStorage } from "@/lib/storage";
import type { UploadTarget } from "@/lib/storage/types";
import { planUpload, type UploadRequest } from "./storage-plan";
import { fail, type ActionResult } from "./result";

const SAMPLE_MODE = "Mode contoh: foto tidak disimpan. Hubungkan penyimpanan untuk mengunggah.";
export async function requestUploadTarget(
  req: UploadRequest,
): Promise<ActionResult<{ target: UploadTarget }>> {
  await requireAdmin(["owner", "editor"]);
  const plan = planUpload(req);
  if (!plan) return fail("Tujuan unggahan tidak valid.");
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const path = `${plan.dir}/${crypto.randomUUID()}.webp`;
  try {
    const target = await getStorage().createUploadTarget(plan.bucket, path, "image/webp");
    return { ok: true, data: { target } };
  } catch {
    return fail("Unggahan belum bisa dimulai. Coba lagi sebentar.");
  }
}
