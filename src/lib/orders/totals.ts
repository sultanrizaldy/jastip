import type { OrderItemView } from "./types";

/**
 * Total terkonfirmasi dari barang yang benar-benar dibeli untuk pembeli (ORDERS 4).
 * Barang yang tidak ada atau dibatalkan tidak dihitung; harga yang berubah memakai harga satuan baru.
 * Mengembalikan null selama masih ada barang yang belum dicek, supaya total tidak terlihat final.
 */
export function confirmedTotal(items: readonly OrderItemView[], discount = 0): number | null {
  if (items.some((i) => i.state === "pending")) return null;
  const sum = items
    .filter((i) => i.state !== "unavailable" && i.state !== "cancelled")
    .reduce((s, i) => s + (i.confirmedUnitPrice ?? i.unitPrice) * i.qty, 0);
  return Math.max(0, sum - discount);
}

/** Pesanan masih punya barang yang harganya naik/turun dan belum disetujui pembeli. */
export const hasPriceChange = (items: readonly OrderItemView[]): boolean =>
  items.some((i) => i.state === "price_changed");
