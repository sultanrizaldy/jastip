/**
 * Sumber logika harga tunggal. Semua nilai integer rupiah.
 * Server menghitung ulang harga dengan fungsi-fungsi ini; harga dari klien tidak dipercaya.
 */

export const MAX_QTY_PER_ITEM = 10;
export const MAX_ITEMS_PER_TITIPAN = 30;

export interface PricedProduct {
  sellingPrice: number;
  promoPrice: number | null;
  promoStartsAt: string | Date | null;
  promoEndsAt: string | Date | null;
}

const toMs = (value: string | Date): number => new Date(value).getTime();

export function isPromoActive(product: PricedProduct, now: Date = new Date()): boolean {
  if (product.promoPrice === null || !product.promoStartsAt || !product.promoEndsAt) return false;
  const t = now.getTime();
  return toMs(product.promoStartsAt) <= t && t < toMs(product.promoEndsAt);
}

/** Harga yang dibayar pembeli sekarang: harga promo bila aktif, selain itu harga jual. */
export function effectivePrice(product: PricedProduct, now: Date = new Date()): number {
  return isPromoActive(product, now) && product.promoPrice !== null
    ? product.promoPrice
    : product.sellingPrice;
}

/** Saran harga jual untuk form admin: harga toko setelah diskon + fee. Admin boleh menimpa. */
export function suggestSellingPrice(
  storePrice: number,
  storeSalePrice: number | null,
  fee: number,
): number {
  return (storeSalePrice ?? storePrice) + fee;
}

/** Persen hemat dibanding harga pembanding, dibulatkan seperti kolom `save_pct` di database. */
export function savePercent(selling: number, reference: number | null): number | null {
  if (reference === null || reference <= 0 || reference <= selling) return null;
  return Math.round((1 - selling / reference) * 100);
}

export interface TitipanLineInput {
  unitPrice: number;
  qty: number;
}

export function lineTotal(line: TitipanLineInput): number {
  return line.unitPrice * line.qty;
}

export function estimateTotal(lines: readonly TitipanLineInput[]): number {
  return lines.reduce((sum, line) => sum + lineTotal(line), 0);
}
