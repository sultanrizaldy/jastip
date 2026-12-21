import { formatRupiah } from "../format";

/** Aturan kode promo yang sudah digabung dengan promosinya (DATA_MODEL: promo_codes + promotions). */
export interface PromoCodeRule {
  code: string;
  kind: "fee_waiver" | "fee_percent_off" | "price_percent_off" | "price_amount_off";
  value: number;
  minSubtotal: number | null;
  maxUses: number | null;
  usedCount: number;
  perCustomerLimit: number | null;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
}

export const normalizeCode = (raw: string): string => raw.trim().toUpperCase().replace(/\s+/g, "");

const DATE = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  timeZone: "Asia/Jakarta",
});

export type PromoResult =
  { ok: true; discount: number; label: string } | { ok: false; error: string };

/**
 * Menghitung potongan dari kode. Pesan galat mengikuti desain O5.5. Potongan tidak pernah melebihi
 * subtotal; persen dibulatkan ke Rp1.000 terdekat seperti promosi harga.
 * `fee` = jumlah fee seluruh isi Titipan. `usedByCustomer` = berapa kali pelanggan ini sudah memakai kode.
 */
export function evaluatePromoCode(
  rule: PromoCodeRule | null,
  ctx: { subtotal: number; fee: number; usedByCustomer?: number; now?: Date },
): PromoResult {
  if (!rule || !rule.isActive)
    return { ok: false, error: "Kode tidak ditemukan. Cek lagi huruf dan angkanya." };
  const now = (ctx.now ?? new Date()).getTime();
  if (rule.startsAt && Date.parse(rule.startsAt) > now)
    return {
      ok: false,
      error: `Kode belum berlaku. Mulai ${DATE.format(new Date(rule.startsAt))}.`,
    };
  if (rule.endsAt && Date.parse(rule.endsAt) <= now)
    return { ok: false, error: "Kode sudah berakhir." };
  if (rule.maxUses !== null && rule.usedCount >= rule.maxUses)
    return { ok: false, error: "Kode sudah habis dipakai." };
  if (rule.perCustomerLimit !== null && (ctx.usedByCustomer ?? 0) >= rule.perCustomerLimit)
    return { ok: false, error: "Kode ini sudah kamu pakai." };
  if (rule.minSubtotal !== null && ctx.subtotal < rule.minSubtotal)
    return {
      ok: false,
      error: `Belanja minimum ${formatRupiah(rule.minSubtotal)} untuk kode ini.`,
    };

  let discount: number;
  switch (rule.kind) {
    case "fee_waiver":
      discount = ctx.fee;
      break;
    case "fee_percent_off":
      discount = Math.round((ctx.fee * rule.value) / 100 / 1000) * 1000;
      break;
    case "price_percent_off":
      discount = Math.round((ctx.subtotal * rule.value) / 100 / 1000) * 1000;
      break;
    case "price_amount_off":
      discount = rule.value;
      break;
  }
  discount = Math.max(0, Math.min(discount, ctx.subtotal));
  return { ok: true, discount, label: rule.code };
}
