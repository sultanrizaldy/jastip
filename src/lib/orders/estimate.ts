import { evaluatePromoCode, type PromoCodeRule } from "./promo-code";

export interface EstimateLine {
  /** Harga satuan efektif sekarang (sudah termasuk fee dan promosi harga). */
  unitPrice: number;
  /** Bagian fee di harga satuan, hanya untuk promo fee. */
  unitFee: number;
  qty: number;
}

export interface Estimate {
  subtotal: number;
  fee: number;
  discount: number;
  total: number;
  promo: { code: string; discount: number } | null;
  promoError: string | null;
}

/**
 * Estimasi pesanan. Dihitung di server dari harga database; klien hanya mengirim id, ukuran, jumlah, dan kode.
 * Total terkonfirmasi tetap ditentukan admin setelah stok dicek (ORDERS 2).
 */
export function estimateOrder(
  lines: readonly EstimateLine[],
  rule: PromoCodeRule | null,
  opts: { codeGiven: boolean; usedByCustomer?: number; now?: Date } = { codeGiven: false },
): Estimate {
  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.qty, 0);
  const fee = lines.reduce((s, l) => s + l.unitFee * l.qty, 0);
  if (!opts.codeGiven)
    return { subtotal, fee, discount: 0, total: subtotal, promo: null, promoError: null };
  const r = evaluatePromoCode(rule, {
    subtotal,
    fee,
    usedByCustomer: opts.usedByCustomer,
    now: opts.now,
  });
  if (!r.ok)
    return { subtotal, fee, discount: 0, total: subtotal, promo: null, promoError: r.error };
  return {
    subtotal,
    fee,
    discount: r.discount,
    total: subtotal - r.discount,
    promo: { code: r.label, discount: r.discount },
    promoError: null,
  };
}
