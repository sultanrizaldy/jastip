import "server-only";
import { z } from "zod";
import { fixturesEnabled } from "../fixtures";
import { findFixtureOrder } from "../fixtures/orders";
import { ORDER_SELECT, orderRow, toAdminOrder, toBuyerOrder } from "../orders/map";
import { isPublicToken } from "../orders/token";
import type { BuyerOrder } from "../orders/types";
import { createAdminClient } from "../supabase/admin";

/**
 * Pembeli membaca pesanannya lewat token rahasia. Anon tidak punya akses ke tabel pesanan (RLS),
 * jadi dibaca di server dengan service role, dan hasilnya sudah dibersihkan dari data pribadi.
 * Tidak di-cache: status harus selalu terbaru.
 */
export async function getBuyerOrder(token: string): Promise<BuyerOrder | null> {
  if (!isPublicToken(token)) return null;
  if (fixturesEnabled()) {
    const o = findFixtureOrder(token);
    return o ? toBuyerOrder(o) : null;
  }
  const { data, error } = await createAdminClient()
    .from("orders")
    .select(ORDER_SELECT)
    .eq("public_token", token)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return toBuyerOrder(toAdminOrder(orderRow.parse(data)));
}

export const paymentInstructionsSchema = z.object({
  banks: z
    .array(
      z.object({
        bank: z.string().max(40),
        number: z.string().max(40),
        holder: z.string().max(80),
      }),
    )
    .max(4)
    .default([]),
  qrisPath: z.string().nullable().default(null),
  deadlineHours: z.number().int().min(1).max(168).default(24),
  note: z.string().max(280).nullable().default(null),
});
export type PaymentInstructions = z.infer<typeof paymentInstructionsSchema>;

const FIXTURE_PAYMENT: PaymentInstructions = {
  banks: [{ bank: "BCA", number: "123 456 7890", holder: "Nama Pemilik (contoh)" }],
  qrisPath: null,
  deadlineHours: 24,
  note: null,
};

/** Rekening dan QRIS dari pengaturan `private.payment`. Hanya dibaca di server, ditampilkan setelah stok dikonfirmasi. */
export async function getPaymentInstructions(): Promise<PaymentInstructions> {
  if (fixturesEnabled()) return FIXTURE_PAYMENT;
  const { data, error } = await createAdminClient()
    .from("settings")
    .select("value")
    .eq("key", "private.payment")
    .maybeSingle();
  if (error) throw error;
  return paymentInstructionsSchema.parse(data?.value ?? {});
}
