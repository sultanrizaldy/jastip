/** Logika murni aksi massal (ADMIN 6.4). Server menghitung ulang; klien hanya memakai ini untuk pratinjau. */

export type PriceOp = {
  mode: "percent" | "rupiah";
  direction: "up" | "down";
  amount: number;
  /** Pembulatan ke kelipatan ini (bawaan Rp1.000). 0 berarti tanpa pembulatan. */
  roundTo?: number;
};

/** Batas aman: perubahan di atas ini memunculkan peringatan di pratinjau. */
export const BULK_PRICE_WARN_PCT = 50;

export function applyPriceOp(current: number, op: PriceOp): number {
  const delta = op.mode === "percent" ? (current * op.amount) / 100 : op.amount;
  const raw = op.direction === "up" ? current + delta : current - delta;
  const step = op.roundTo ?? 1000;
  const rounded = step > 0 ? Math.round(raw / step) * step : Math.round(raw);
  return Math.max(0, rounded);
}

export interface PricePreviewRow {
  id: string;
  name: string;
  from: number;
  to: number;
  /** Perubahan dalam persen terhadap harga lama (bisa negatif). */
  changePct: number;
  warn: boolean;
}

export function previewPriceOp(
  rows: { id: string; name: string; sellingPrice: number }[],
  op: PriceOp,
): PricePreviewRow[] {
  return rows.map((r) => {
    const to = applyPriceOp(r.sellingPrice, op);
    const changePct =
      r.sellingPrice === 0 ? 0 : Math.round(((to - r.sellingPrice) / r.sellingPrice) * 100);
    return {
      id: r.id,
      name: r.name,
      from: r.sellingPrice,
      to,
      changePct,
      warn: Math.abs(changePct) > BULK_PRICE_WARN_PCT || to === 0,
    };
  });
}
