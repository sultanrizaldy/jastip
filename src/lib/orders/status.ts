/**
 * Status pesanan (ORDERS 3). Aturan peralihan sama dengan fungsi SQL `order_status_allowed`;
 * database tetap penjaga terakhir, ini dipakai UI agar hanya menawarkan tombol yang sah.
 */
export const ORDER_STATUSES = [
  "submitted",
  "stock_checked",
  "partially_confirmed",
  "awaiting_payment",
  "paid",
  "purchased",
  "packed",
  "ready",
  "delivered",
  "completed",
  "cancelled",
  "rejected",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATES = ["unpaid", "partial", "paid", "refunded", "credit"] as const;
export type PaymentState = (typeof PAYMENT_STATES)[number];

export const ITEM_STATES = [
  "pending",
  "confirmed",
  "price_changed",
  "unavailable",
  "purchased",
  "cancelled",
] as const;
export type ItemState = (typeof ITEM_STATES)[number];

export const FULFILLMENTS = ["pickup", "courier", "instant"] as const;
export type Fulfillment = (typeof FULFILLMENTS)[number];

const NEXT: Record<OrderStatus, readonly OrderStatus[]> = {
  submitted: ["stock_checked", "partially_confirmed", "awaiting_payment", "cancelled", "rejected"],
  stock_checked: ["awaiting_payment", "partially_confirmed", "cancelled", "rejected"],
  partially_confirmed: ["awaiting_payment", "stock_checked", "cancelled", "rejected"],
  awaiting_payment: ["paid", "cancelled"],
  paid: ["purchased", "cancelled"],
  purchased: ["packed", "ready", "cancelled"],
  packed: ["ready", "cancelled"],
  ready: ["delivered", "completed", "cancelled"],
  delivered: ["completed"],
  completed: [],
  cancelled: [],
  rejected: [],
};

export const nextStatuses = (s: OrderStatus): readonly OrderStatus[] => NEXT[s];
export const canMoveStatus = (from: OrderStatus, to: OrderStatus): boolean =>
  from === to || NEXT[from].includes(to);
export const isTerminal = (s: OrderStatus): boolean => NEXT[s].length === 0;

/** Pembeli hanya boleh membatalkan sebelum dibayar (ORDERS 8). */
export function buyerCanCancel(status: OrderStatus, payment: PaymentState): boolean {
  if (payment !== "unpaid") return false;
  return (
    status === "submitted" ||
    status === "stock_checked" ||
    status === "partially_confirmed" ||
    status === "awaiting_payment"
  );
}

/** Pembeli boleh mengunggah bukti hanya saat menunggu bayar atau dibayar sebagian. */
export function buyerCanUploadProof(status: OrderStatus, payment: PaymentState): boolean {
  return status === "awaiting_payment" && (payment === "unpaid" || payment === "partial");
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  submitted: "Menunggu cek",
  stock_checked: "Stok dicek",
  partially_confirmed: "Sebagian dikonfirmasi",
  awaiting_payment: "Menunggu bayar",
  paid: "Dibayar",
  purchased: "Dibeli",
  packed: "Dikemas",
  ready: "Siap diambil",
  delivered: "Diserahkan",
  completed: "Selesai",
  cancelled: "Dibatalkan",
  rejected: "Ditolak",
};

export const PAYMENT_LABEL: Record<PaymentState, string> = {
  unpaid: "Belum dibayar",
  partial: "Dibayar sebagian",
  paid: "Lunas",
  refunded: "Dikembalikan",
  credit: "Jadi kredit",
};

export const ITEM_LABEL: Record<ItemState, string> = {
  pending: "Menunggu cek",
  confirmed: "Ada",
  price_changed: "Harga berubah",
  unavailable: "Tidak tersedia",
  purchased: "Sudah dibeli",
  cancelled: "Dibatalkan",
};

export const FULFILLMENT_LABEL: Record<Fulfillment, string> = {
  pickup: "Ambil langsung",
  courier: "Kurir",
  instant: "Instan",
};

/** Langkah garis waktu pembeli (O2). Mengembalikan indeks langkah yang sedang berjalan. */
export const BUYER_STEPS = [
  { label: "Pesanan diterima", sub: "Titipanmu sudah tercatat" },
  { label: "Stok dicek", sub: "Admin cek ke toko" },
  { label: "Menunggu pembayaran", sub: "Bayar setelah stok pasti" },
  { label: "Dibeli dan dikemas", sub: "Admin belanja di JPO" },
  { label: "Siap diambil", sub: "Kamu dikabari lewat WhatsApp" },
  { label: "Selesai", sub: "" },
] as const;

export function buyerStepIndex(s: OrderStatus): number {
  switch (s) {
    case "submitted":
      return 1;
    case "stock_checked":
    case "partially_confirmed":
      return 1;
    case "awaiting_payment":
      return 2;
    case "paid":
    case "purchased":
    case "packed":
      return 3;
    case "ready":
    case "delivered":
      return 4;
    case "completed":
      return 6;
    default:
      return 0;
  }
}
