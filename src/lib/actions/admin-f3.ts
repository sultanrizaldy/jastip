"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin/session";
import { fixturesEnabled } from "@/lib/fixtures";
import { TAGS } from "@/lib/queries/cache";
import {
  batchInputSchema,
  paymentSettingsSchema,
  promoCodeInputSchema,
  type BatchInput,
  type PromoCodeInput,
} from "@/lib/schemas/admin-f3";
import { getStorage } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import { fail, type ActionResult } from "./result";

const SAMPLE_MODE = "Mode contoh: perubahan tidak disimpan. Hubungkan Supabase untuk menyimpan.";

function dbMessage(error: { code?: string; message: string }): string {
  if (error.code === "42501") return "Kamu tidak punya izin untuk perubahan ini.";
  if (error.code === "23505") return "Data itu sudah ada. Cek kode atau batch yang terbuka.";
  if (error.code === "23514") return "Ada isian yang melewati batas. Cek lagi.";
  return "Belum bisa menyimpan. Coba lagi sebentar.";
}

const bustBatches = () => {
  revalidateTag(TAGS.marketing, "max");
  revalidatePath("/admin/pesanan/batch");
};

/** Membuat atau mengubah batch. Hanya satu batch boleh terbuka; database yang menjaganya (indeks unik). */
export async function saveBatch(id: string | null, input: unknown): Promise<ActionResult> {
  const session = await requireAdmin(["owner", "editor"]);
  const p = batchInputSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]!.message, String(p.error.issues[0]!.path[0]));
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const v: BatchInput = p.data;
  const row = {
    name: v.name,
    status: v.status,
    opens_at: v.opensAt,
    closes_at: v.closesAt,
    visit_date: v.visitDate,
    note: v.note || null,
    updated_by: session.userId,
  };
  const db = await createServerSupabase();
  const { error } = id
    ? await db.from("batches").update(row).eq("id", id)
    : await db.from("batches").insert({ ...row, created_by: session.userId });
  if (error)
    return fail(
      error.code === "23505"
        ? "Sudah ada batch yang terbuka. Tutup dulu batch itu."
        : dbMessage(error),
      error.code === "23505" ? "status" : undefined,
    );
  bustBatches();
  return { ok: true };
}

/** Menutup batch: Titipan baru tidak masuk lagi, pesanan yang sudah masuk tetap diproses. */
export async function closeBatch(id: string): Promise<ActionResult> {
  const session = await requireAdmin(["owner", "editor"]);
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const { error } = await (
    await createServerSupabase()
  )
    .from("batches")
    .update({ status: "closed", updated_by: session.userId })
    .eq("id", id)
    .eq("status", "open");
  if (error) return fail(dbMessage(error));
  bustBatches();
  return { ok: true };
}

export async function openBatch(id: string): Promise<ActionResult> {
  const session = await requireAdmin(["owner", "editor"]);
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const { error } = await (
    await createServerSupabase()
  )
    .from("batches")
    .update({ status: "open", updated_by: session.userId })
    .eq("id", id)
    .eq("status", "planned");
  if (error)
    return fail(
      error.code === "23505"
        ? "Sudah ada batch yang terbuka. Tutup dulu batch itu."
        : dbMessage(error),
    );
  bustBatches();
  return { ok: true };
}

/**
 * Kode promo memakai satu baris `promotions` pendamping untuk jenis dan nilainya. Barisnya selalu
 * nonaktif supaya tidak ikut mengubah harga katalog; yang menentukan kode berlaku adalah `promo_codes`.
 */
export async function savePromoCode(id: string | null, input: unknown): Promise<ActionResult> {
  const session = await requireAdmin(["owner", "editor"]);
  const p = promoCodeInputSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]!.message, String(p.error.issues[0]!.path[0]));
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const v: PromoCodeInput = p.data;
  const db = await createServerSupabase();

  const promoRow = {
    name: `Kode ${v.code}`,
    kind: v.kind,
    value: v.kind === "fee_waiver" ? 0 : v.value,
    min_subtotal: v.minSubtotal,
    is_active: false,
    updated_by: session.userId,
  };
  let promotionId: string;
  if (id) {
    const { data: cur } = await db
      .from("promo_codes")
      .select("promotion_id")
      .eq("id", id)
      .maybeSingle();
    if (!cur) return fail("Kode tidak ditemukan.");
    promotionId = cur.promotion_id;
    const { error } = await db.from("promotions").update(promoRow).eq("id", promotionId);
    if (error) return fail(dbMessage(error));
  } else {
    const { data, error } = await db
      .from("promotions")
      .insert({ ...promoRow, created_by: session.userId })
      .select("id")
      .single();
    if (error || !data) return fail(error ? dbMessage(error) : "Belum bisa menyimpan.");
    promotionId = data.id;
  }

  const codeRow = {
    code: v.code,
    promotion_id: promotionId,
    max_uses: v.maxUses,
    per_customer_limit: v.perCustomerLimit,
    starts_at: v.startsAt,
    ends_at: v.endsAt,
    is_active: v.isActive,
  };
  const { error } = id
    ? await db.from("promo_codes").update(codeRow).eq("id", id)
    : await db.from("promo_codes").insert(codeRow);
  if (error) {
    // A new code that failed leaves no orphan promotion behind.
    if (!id) await db.from("promotions").delete().eq("id", promotionId);
    return fail(
      error.code === "23505" ? "Kode itu sudah dipakai. Pilih kode lain." : dbMessage(error),
      error.code === "23505" ? "code" : undefined,
    );
  }
  revalidatePath("/admin/pesanan/kode");
  return { ok: true };
}

export async function togglePromoCode(id: string, isActive: boolean): Promise<ActionResult> {
  await requireAdmin(["owner", "editor"]);
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const { error } = await (
    await createServerSupabase()
  )
    .from("promo_codes")
    .update({ is_active: isActive })
    .eq("id", id);
  if (error) return fail(dbMessage(error));
  revalidatePath("/admin/pesanan/kode");
  return { ok: true };
}

/**
 * Anonimkan pelanggan (O5.2). Hanya pemilik. Data pribadi diganti penanda, pesanan dan angka tetap ada.
 * Bukti bayar dihapus dari penyimpanan lebih dulu karena SQL tidak bisa menjangkaunya.
 */
export async function anonymizeCustomer(customerId: string): Promise<ActionResult> {
  await requireAdmin(["owner"]);
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const admin = createAdminClient();
  const { data: proofs } = await admin
    .from("payments")
    .select("id, proof_path, orders!inner ( customer_id )")
    .eq("orders.customer_id", customerId)
    .not("proof_path", "is", null);
  const paths = (proofs ?? []).flatMap((p) => (p.proof_path ? [p.proof_path] : []));
  if (paths.length > 0) {
    try {
      await getStorage().remove("payment-proofs", paths);
    } catch {
      return fail("Bukti bayar belum bisa dihapus. Pelanggan belum dianonimkan, coba lagi.");
    }
    await admin
      .from("payments")
      .update({ proof_path: null })
      .in(
        "id",
        (proofs ?? []).map((p) => p.id),
      );
  }
  const { error } = await admin.rpc("anonymize_customer", { p_customer: customerId });
  if (error)
    return fail(
      error.code === "P0002"
        ? "Pelanggan ini sudah dianonimkan."
        : "Belum bisa menganonimkan. Coba lagi.",
    );
  revalidatePath("/admin/pelanggan");
  return { ok: true };
}

/**
 * Rekening dan batas waktu bayar (`private.payment`). Hanya pemilik; editor tidak melihat rekening
 * (RLS settings). Gambar QRIS yang sudah ada dipertahankan.
 */
export async function savePaymentSettings(input: unknown): Promise<ActionResult> {
  const session = await requireAdmin(["owner"]);
  const p = paymentSettingsSchema.safeParse(input);
  if (!p.success) {
    const issue = p.error.issues[0]!;
    return fail(issue.message, issue.path.join("."));
  }
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const db = await createServerSupabase();
  const { data: cur } = await db
    .from("settings")
    .select("value")
    .eq("key", "private.payment")
    .maybeSingle();
  const qrisPath =
    cur?.value && typeof cur.value === "object" && "qrisPath" in cur.value
      ? ((cur.value as { qrisPath: string | null }).qrisPath ?? null)
      : null;
  const { error } = await db.from("settings").upsert({
    key: "private.payment",
    value: { ...p.data, note: p.data.note || null, qrisPath },
    updated_by: session.userId,
  });
  if (error) return fail(dbMessage(error));
  revalidatePath("/admin/pengaturan/pembayaran");
  return { ok: true };
}
