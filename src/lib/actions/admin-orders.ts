"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin/session";
import { fixturesEnabled } from "@/lib/fixtures";
import { canMoveStatus, type OrderStatus } from "@/lib/orders/status";
import { confirmedTotal } from "@/lib/orders/totals";
import { getPaymentInstructions } from "@/lib/queries/orders";
import {
  adminNoteSchema,
  itemStateSchema,
  logMessageSchema,
  moveOrderSchema,
  recordPaymentSchema,
  reviewPaymentSchema,
} from "@/lib/schemas/admin-order";
import { createAdminClient } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import { fail, type ActionResult } from "./result";

const SAMPLE_MODE = "Mode contoh: perubahan tidak disimpan. Hubungkan Supabase untuk menyimpan.";
/** Pemilik dan kasir mengubah pesanan; editor hanya membaca (DATA_MODEL 9). */
const STAFF = ["owner", "cashier"] as const;

function dbMessage(error: { code?: string; message: string }): string {
  if (error.code === "42501") return "Kamu tidak punya izin untuk perubahan ini.";
  if (error.code === "23514") return "Perubahan ini tidak diizinkan untuk status pesanan sekarang.";
  return "Belum bisa menyimpan. Coba lagi sebentar.";
}

const refresh = (id: string) => {
  revalidatePath("/admin/pesanan");
  revalidatePath(`/admin/pesanan/${id}`);
};

async function currentStatus(orderId: string): Promise<OrderStatus | null> {
  const { data } = await (
    await createServerSupabase()
  )
    .from("orders")
    .select("status")
    .eq("id", orderId)
    .maybeSingle();
  return (data?.status as OrderStatus | undefined) ?? null;
}

/** Pindah status. Urutan yang sah dicek di sini dan sekali lagi oleh trigger database. */
export async function moveOrder(orderId: string, input: unknown): Promise<ActionResult> {
  await requireAdmin([...STAFF]);
  const p = moveOrderSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]!.message, String(p.error.issues[0]!.path[0]));
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const { to, reason } = p.data;
  if ((to === "cancelled" || to === "rejected") && !reason)
    return fail("Tulis alasannya dulu.", "reason");
  const from = await currentStatus(orderId);
  if (!from) return fail("Pesanan tidak ditemukan.");
  if (!canMoveStatus(from, to)) return fail("Status itu belum bisa dipilih dari status sekarang.");

  const patch: Record<string, unknown> = { status: to };
  if (to === "cancelled" || to === "rejected") patch.cancel_reason = reason;
  if (to === "awaiting_payment") {
    const pay = await getPaymentInstructions();
    patch.payment_deadline = new Date(Date.now() + pay.deadlineHours * 3_600_000).toISOString();
  }
  const { error } = await (
    await createServerSupabase()
  )
    .from("orders")
    .update(patch)
    .eq("id", orderId);
  if (error) return fail(dbMessage(error));
  refresh(orderId);
  return { ok: true };
}

/** Konfirmasi satu barang, lalu hitung ulang total terkonfirmasi dari semua barang pesanan itu. */
export async function setItemState(itemId: string, input: unknown): Promise<ActionResult> {
  await requireAdmin([...STAFF]);
  const p = itemStateSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]!.message, String(p.error.issues[0]!.path[0]));
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const db = await createServerSupabase();
  const { data: row, error: readErr } = await db
    .from("order_items")
    .select("order_id")
    .eq("id", itemId)
    .maybeSingle();
  if (readErr || !row) return fail("Barang tidak ditemukan.");
  const { error } = await db
    .from("order_items")
    .update({
      state: p.data.state,
      confirmed_unit_price: p.data.state === "price_changed" ? p.data.confirmedUnitPrice : null,
    })
    .eq("id", itemId);
  if (error) return fail(dbMessage(error));

  const { data: all } = await db
    .from("order_items")
    .select("id, qty, unit_price, state, confirmed_unit_price")
    .eq("order_id", row.order_id);
  const { data: ord } = await db
    .from("orders")
    .select("discount_total")
    .eq("id", row.order_id)
    .maybeSingle();
  const total = confirmedTotal(
    (all ?? []).map((i) => ({
      id: i.id,
      productId: null,
      brand: "",
      name: "",
      color: null,
      size: null,
      imagePath: null,
      qty: i.qty,
      unitPrice: i.unit_price,
      unitFee: 0,
      state: i.state,
      confirmedUnitPrice: i.confirmed_unit_price,
      adminNote: null,
    })),
    ord?.discount_total ?? 0,
  );
  const { error: totalErr } = await db
    .from("orders")
    .update({ total_confirmed: total })
    .eq("id", row.order_id);
  if (totalErr) return fail(dbMessage(totalErr));
  refresh(row.order_id);
  return { ok: true };
}

/** Catat pembayaran, refund, atau kredit yang diterima langsung oleh pemilik. Langsung terverifikasi. */
export async function recordPayment(orderId: string, input: unknown): Promise<ActionResult> {
  const session = await requireAdmin([...STAFF]);
  const p = recordPaymentSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]!.message, String(p.error.issues[0]!.path[0]));
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const now = new Date().toISOString();
  const { error } = await (await createServerSupabase()).from("payments").insert({
    order_id: orderId,
    kind: p.data.kind,
    method: p.data.method,
    amount: p.data.amount,
    note: p.data.note || null,
    state: "verified",
    paid_at: now,
    verified_by: session.userId,
    verified_at: now,
  });
  if (error) return fail(dbMessage(error));
  refresh(orderId);
  return { ok: true };
}

export async function reviewPayment(paymentId: string, input: unknown): Promise<ActionResult> {
  const session = await requireAdmin([...STAFF]);
  const p = reviewPaymentSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]!.message, String(p.error.issues[0]!.path[0]));
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const db = await createServerSupabase();
  const { data: row } = await db
    .from("payments")
    .select("order_id, state")
    .eq("id", paymentId)
    .maybeSingle();
  if (!row) return fail("Pembayaran tidak ditemukan.");
  if (row.state !== "submitted") return fail("Bukti ini sudah diperiksa.");
  const verify = p.data.decision === "verify";
  const { error } = await db
    .from("payments")
    .update({
      state: verify ? "verified" : "rejected",
      reject_reason: verify ? null : p.data.reason,
      paid_at: verify ? new Date().toISOString() : null,
      verified_by: session.userId,
      verified_at: new Date().toISOString(),
    })
    .eq("id", paymentId);
  if (error) return fail(dbMessage(error));
  refresh(row.order_id);
  return { ok: true };
}

export async function saveAdminNote(orderId: string, input: unknown): Promise<ActionResult> {
  await requireAdmin([...STAFF]);
  const p = adminNoteSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]!.message, "note");
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const { error } = await (
    await createServerSupabase()
  )
    .from("orders")
    .update({ admin_note: p.data.note || null })
    .eq("id", orderId);
  if (error) return fail(dbMessage(error));
  refresh(orderId);
  return { ok: true };
}

/** Catat bahwa admin membuka WhatsApp dengan templat tertentu. Tidak mengirim apa pun sendiri. */
export async function logWhatsAppMessage(orderId: string, input: unknown): Promise<ActionResult> {
  const session = await requireAdmin([...STAFF]);
  const p = logMessageSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]!.message, String(p.error.issues[0]!.path[0]));
  if (fixturesEnabled()) return { ok: true };
  const db = await createServerSupabase();
  const { data: o } = await db
    .from("orders")
    .select("customers ( whatsapp )")
    .eq("id", orderId)
    .maybeSingle();
  const c = o?.customers as { whatsapp: string } | { whatsapp: string }[] | null | undefined;
  const to = Array.isArray(c) ? c[0]?.whatsapp : c?.whatsapp;
  if (!to) return fail("Nomor pembeli tidak ditemukan.");
  const { error } = await db.from("notification_log").insert({
    order_id: orderId,
    to_whatsapp: to,
    template_key: p.data.template,
    body: p.data.body,
    sent_by: session.userId,
  });
  if (error) return fail(dbMessage(error));
  await db.from("order_events").insert({
    order_id: orderId,
    kind: "message",
    actor_type: "admin",
    actor_id: session.userId,
    note: p.data.template,
  });
  refresh(orderId);
  return { ok: true };
}

/** URL bukti bayar berlaku 5 menit. Hanya pemilik dan kasir; bucket tidak punya policy untuk anon atau admin biasa. */
export async function getProofUrl(paymentId: string): Promise<ActionResult<{ url: string }>> {
  await requireAdmin([...STAFF]);
  if (fixturesEnabled()) return fail("Mode contoh: tidak ada bukti bayar asli.");
  const { data: row } = await (
    await createServerSupabase()
  )
    .from("payments")
    .select("proof_path")
    .eq("id", paymentId)
    .maybeSingle();
  if (!row?.proof_path) return fail("Pembayaran ini tidak punya bukti.");
  const { data, error } = await createAdminClient()
    .storage.from("payment-proofs")
    .createSignedUrl(row.proof_path, 300);
  if (error || !data) return fail("Bukti belum bisa dibuka. Coba lagi sebentar.");
  return { ok: true, data: { url: data.signedUrl } };
}
