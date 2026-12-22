import type { OrderStatus, PaymentState } from "./status";
import type { AdminOrder } from "./types";

/**
 * Baris ringan untuk daftar inbox. Daftar tidak butuh barang, foto, riwayat, atau alamat: semua itu hanya
 * dibuka di halaman pesanan. Mengambil seluruhnya untuk 300 pesanan dulu membuat inbox lambat dibuka.
 */
export interface InboxOrder {
  id: string;
  number: string;
  status: OrderStatus;
  paymentState: PaymentState;
  batchName: string | null;
  submittedAt: string;
  due: number;
  itemCount: number;
  /** Hanya status tiap pembayaran, cukup untuk tahu ada bukti yang menunggu dicek. */
  payments: { state: string }[];
  customer: { name: string; whatsapp: string };
}

export function toInboxOrder(o: AdminOrder): InboxOrder {
  return {
    id: o.id,
    number: o.number,
    status: o.status,
    paymentState: o.paymentState,
    batchName: o.batchName,
    submittedAt: o.submittedAt,
    due: o.due,
    itemCount: o.items.reduce((s, i) => s + i.qty, 0),
    payments: o.payments.map((p) => ({ state: p.state })),
    customer: { name: o.customer.name, whatsapp: o.customer.whatsapp },
  };
}

/** Bukti bayar yang sudah dikirim pembeli tapi belum dicek admin. */
export const hasProofToCheck = (o: Pick<InboxOrder, "payments">): boolean =>
  o.payments.some((p) => p.state === "submitted");

/** Tab inbox pesanan (ADMIN 10). Satu pesanan masuk tepat ke satu tab; tab "verifikasi" diutamakan. */
export const ORDER_TABS = [
  { key: "baru", label: "Baru" },
  { key: "cek", label: "Perlu cek stok" },
  { key: "bayar", label: "Menunggu bayar" },
  { key: "verifikasi", label: "Perlu verifikasi" },
  { key: "siap", label: "Diproses" },
  { key: "selesai", label: "Selesai" },
  { key: "batal", label: "Batal" },
] as const;
export type OrderTab = (typeof ORDER_TABS)[number]["key"];

export const isOrderTab = (v: string | undefined): v is OrderTab =>
  ORDER_TABS.some((t) => t.key === v);

export function tabOf(o: {
  status: OrderStatus;
  payments: readonly { state: string }[];
}): OrderTab {
  if (
    (o.status === "awaiting_payment" || o.status === "paid") &&
    o.payments.some((p) => p.state === "submitted")
  )
    return "verifikasi";
  switch (o.status) {
    case "submitted":
      return "baru";
    case "stock_checked":
    case "partially_confirmed":
      return "cek";
    case "awaiting_payment":
      return "bayar";
    case "paid":
    case "purchased":
    case "packed":
    case "ready":
    case "delivered":
      return "siap";
    case "completed":
      return "selesai";
    case "cancelled":
    case "rejected":
      return "batal";
  }
}

export function countByTab(
  orders: readonly Parameters<typeof tabOf>[0][],
): Record<OrderTab, number> {
  const out = Object.fromEntries(ORDER_TABS.map((t) => [t.key, 0])) as Record<OrderTab, number>;
  for (const o of orders) out[tabOf(o)] += 1;
  return out;
}

/** Cari berdasarkan nomor, nama, atau nomor WhatsApp (angka saja, 0 atau 62 di depan sama saja). */
export function matchesQuery(o: Pick<InboxOrder, "number" | "customer">, q: string): boolean {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  if (o.number.toLowerCase().includes(needle)) return true;
  if (o.customer.name.toLowerCase().includes(needle)) return true;
  const digits = needle.replace(/\D/g, "");
  if (digits.length >= 4) {
    const local = digits.startsWith("62") ? digits.slice(2) : digits.replace(/^0/, "");
    return o.customer.whatsapp.replace(/^62/, "").includes(local);
  }
  return false;
}
