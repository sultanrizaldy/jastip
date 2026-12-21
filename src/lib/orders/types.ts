import type { Address } from "../schemas/order";
import type { Fulfillment, ItemState, OrderStatus, PaymentState } from "./status";

export interface OrderItemView {
  id: string;
  productId: string | null;
  brand: string;
  name: string;
  color: string | null;
  size: string | null;
  imagePath: string | null;
  qty: number;
  unitPrice: number;
  unitFee: number;
  state: ItemState;
  /** Harga satuan setelah admin cek di toko. Null sampai dikonfirmasi. */
  confirmedUnitPrice: number | null;
  adminNote: string | null;
}

export interface PaymentView {
  id: string;
  kind: "payment" | "refund" | "credit";
  method: "bank_transfer" | "qris" | "cash" | "other";
  amount: number;
  state: "submitted" | "verified" | "rejected";
  hasProof: boolean;
  paidAt: string | null;
  rejectReason: string | null;
  note: string | null;
  createdAt: string;
}

export interface OrderEventView {
  id: string;
  kind: "status" | "item" | "payment" | "note" | "message";
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus | null;
  actor: "admin" | "buyer" | "system";
  note: string | null;
  createdAt: string;
}

/** Pesanan seperti yang dilihat pembeli lewat tautan rahasia. Tanpa nomor WA, alamat lengkap, atau catatan admin. */
export interface BuyerOrder {
  number: string;
  token: string;
  status: OrderStatus;
  paymentState: PaymentState;
  fulfillment: Fulfillment;
  city: string | null;
  batchName: string | null;
  submittedAt: string;
  paymentDeadline: string | null;
  subtotal: number;
  discount: number;
  totalConfirmed: number | null;
  promoCode: string | null;
  items: OrderItemView[];
  payments: PaymentView[];
  /** Total yang harus dibayar: terkonfirmasi bila ada, selain itu estimasi. */
  due: number;
  paid: number;
  cancelReason: string | null;
}

export interface AdminOrder extends BuyerOrder {
  id: string;
  customer: { id: string; name: string; whatsapp: string; marketingOptIn: boolean };
  address: Address | null;
  buyerNote: string | null;
  adminNote: string | null;
  source: string | null;
  campaign: string | null;
  events: OrderEventView[];
  whatsappOpenedAt: string | null;
}

export const orderDue = (o: {
  totalConfirmed: number | null;
  subtotal: number;
  discount: number;
}): number => o.totalConfirmed ?? o.subtotal - o.discount;
