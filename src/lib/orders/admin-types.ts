import type { OrderStatus, PaymentState } from "./status";

export type BatchStatus = "planned" | "open" | "closed" | "done";

export interface AdminBatch {
  id: string;
  name: string;
  status: BatchStatus;
  opensAt: string;
  closesAt: string;
  visitDate: string | null;
  note: string | null;
  orders: number;
  /** Jumlah estimasi pesanan yang belum dibatalkan. */
  estimate: number;
}

export const BATCH_LABEL: Record<BatchStatus, string> = {
  planned: "Direncanakan",
  open: "Terbuka",
  closed: "Ditutup",
  done: "Selesai",
};

export interface BatchOrderCounts {
  total: number;
  unchecked: number;
  awaitingPayment: number;
  estimate: number;
}

export interface AdminCustomer {
  id: string;
  name: string;
  whatsapp: string;
  marketingOptIn: boolean;
  consentAt: string;
  consentVersion: string;
  anonymizedAt: string | null;
  ordersCount: number;
  totalConfirmed: number;
  firstOrderAt: string | null;
  lastOrderAt: string | null;
  createdAt: string;
  /** Jumlah kredit yang dicatat di semua pesanannya. */
  credit: number;
}

export interface CustomerOrderRow {
  id: string;
  number: string;
  submittedAt: string;
  due: number;
  status: OrderStatus;
  paymentState: PaymentState;
}

export interface AdminPromoCode {
  id: string;
  code: string;
  promotionId: string;
  kind: "fee_waiver" | "price_percent_off" | "price_amount_off" | "fee_percent_off";
  value: number;
  minSubtotal: number | null;
  maxUses: number | null;
  usedCount: number;
  perCustomerLimit: number | null;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
}

export type PromoCodeStatus = "active" | "scheduled" | "ended" | "exhausted" | "off";

/** Status tampilan untuk daftar kode. `now` diberikan pemanggil agar fungsi ini murni. */
export function promoCodeStatus(c: AdminPromoCode, now: number): PromoCodeStatus {
  if (!c.isActive) return "off";
  if (c.maxUses !== null && c.usedCount >= c.maxUses) return "exhausted";
  if (c.startsAt && Date.parse(c.startsAt) > now) return "scheduled";
  if (c.endsAt && Date.parse(c.endsAt) <= now) return "ended";
  return "active";
}

export const PROMO_STATUS_LABEL: Record<PromoCodeStatus, string> = {
  active: "Aktif",
  scheduled: "Direncanakan",
  ended: "Berakhir",
  exhausted: "Habis",
  off: "Nonaktif",
};
