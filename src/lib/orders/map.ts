import { z } from "zod";
import type { Address } from "../schemas/order";
import type { InboxOrder } from "./inbox";
import { FULFILLMENTS, ITEM_STATES, ORDER_STATUSES, PAYMENT_STATES } from "./status";
import { orderDue, type AdminOrder, type BuyerOrder, type OrderItemView } from "./types";

/** Kolom pesanan beserta relasinya, untuk satu panggilan PostgREST. */
export const ORDER_SELECT = `
  id, number, public_token, status, payment_state, fulfillment, address, buyer_note, admin_note,
  subtotal_estimated, fee_total, discount_total, total_confirmed, source, campaign, whatsapp_opened_at,
  submitted_at, payment_deadline, cancel_reason,
  customers ( id, name, whatsapp, marketing_opt_in ),
  batches ( name ),
  promo_codes ( code ),
  order_items ( id, product_id, brand_name, product_name, color, size_label, image_path, qty, unit_price, unit_fee, state, confirmed_unit_price, admin_note ),
  payments ( id, kind, method, amount, state, proof_path, paid_at, reject_reason, note, created_at ),
  order_events ( id, kind, from_status, to_status, actor_type, note, created_at )
`;

const one = <T extends z.ZodType>(s: T) =>
  z.preprocess((v) => (Array.isArray(v) ? (v[0] ?? null) : v), s.nullable());

export const orderRow = z.object({
  id: z.uuid(),
  number: z.string(),
  public_token: z.string(),
  status: z.enum(ORDER_STATUSES),
  payment_state: z.enum(PAYMENT_STATES),
  fulfillment: z.enum(FULFILLMENTS),
  address: z.unknown().nullable(),
  buyer_note: z.string().nullable(),
  admin_note: z.string().nullable(),
  subtotal_estimated: z.number().int(),
  fee_total: z.number().int(),
  discount_total: z.number().int(),
  total_confirmed: z.number().int().nullable(),
  source: z.string().nullable(),
  campaign: z.string().nullable(),
  whatsapp_opened_at: z.string().nullable(),
  submitted_at: z.string(),
  payment_deadline: z.string().nullable(),
  cancel_reason: z.string().nullable(),
  customers: one(
    z.object({
      id: z.uuid(),
      name: z.string(),
      whatsapp: z.string(),
      marketing_opt_in: z.boolean(),
    }),
  ),
  batches: one(z.object({ name: z.string() })),
  promo_codes: one(z.object({ code: z.string() })),
  order_items: z.array(
    z.object({
      id: z.uuid(),
      product_id: z.uuid().nullable(),
      brand_name: z.string(),
      product_name: z.string(),
      color: z.string().nullable(),
      size_label: z.string().nullable(),
      image_path: z.string().nullable(),
      qty: z.number().int(),
      unit_price: z.number().int(),
      unit_fee: z.number().int(),
      state: z.enum(ITEM_STATES),
      confirmed_unit_price: z.number().int().nullable(),
      admin_note: z.string().nullable(),
    }),
  ),
  payments: z.array(
    z.object({
      id: z.uuid(),
      kind: z.enum(["payment", "refund", "credit"]),
      method: z.enum(["bank_transfer", "qris", "cash", "other"]),
      amount: z.number().int(),
      state: z.enum(["submitted", "verified", "rejected"]),
      proof_path: z.string().nullable(),
      paid_at: z.string().nullable(),
      reject_reason: z.string().nullable(),
      note: z.string().nullable(),
      created_at: z.string(),
    }),
  ),
  order_events: z
    .array(
      z.object({
        id: z.union([z.number(), z.string()]),
        kind: z.enum(["status", "item", "payment", "note", "message"]),
        from_status: z.enum(ORDER_STATUSES).nullable(),
        to_status: z.enum(ORDER_STATUSES).nullable(),
        actor_type: z.enum(["admin", "buyer", "system"]),
        note: z.string().nullable(),
        created_at: z.string(),
      }),
    )
    .default([]),
});
export type OrderRow = z.infer<typeof orderRow>;

const addressOf = (v: unknown): Address | null => {
  const r = z
    .object({
      recipient: z.string(),
      street: z.string(),
      city: z.string(),
      postalCode: z.string(),
      courierNote: z.string().optional(),
    })
    .safeParse(v);
  return r.success ? r.data : null;
};

export function toAdminOrder(r: OrderRow): AdminOrder {
  const items: OrderItemView[] = r.order_items.map((i) => ({
    id: i.id,
    productId: i.product_id,
    brand: i.brand_name,
    name: i.product_name,
    color: i.color,
    size: i.size_label,
    imagePath: i.image_path,
    qty: i.qty,
    unitPrice: i.unit_price,
    unitFee: i.unit_fee,
    state: i.state,
    confirmedUnitPrice: i.confirmed_unit_price,
    adminNote: i.admin_note,
  }));
  const payments = r.payments
    .map((p) => ({
      id: p.id,
      kind: p.kind,
      method: p.method,
      amount: p.amount,
      state: p.state,
      hasProof: p.proof_path !== null,
      paidAt: p.paid_at,
      rejectReason: p.reject_reason,
      note: p.note,
      createdAt: p.created_at,
    }))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const address = addressOf(r.address);
  const paid = payments
    .filter((p) => p.state === "verified")
    .reduce((s, p) => (p.kind === "payment" ? s + p.amount : s - p.amount), 0);
  const base = {
    totalConfirmed: r.total_confirmed,
    subtotal: r.subtotal_estimated,
    discount: r.discount_total,
  };
  return {
    id: r.id,
    number: r.number,
    token: r.public_token,
    status: r.status,
    paymentState: r.payment_state,
    fulfillment: r.fulfillment,
    city: address?.city ?? null,
    batchName: r.batches?.name ?? null,
    submittedAt: r.submitted_at,
    paymentDeadline: r.payment_deadline,
    subtotal: r.subtotal_estimated,
    discount: r.discount_total,
    totalConfirmed: r.total_confirmed,
    promoCode: r.promo_codes?.code ?? null,
    items,
    payments,
    due: orderDue(base),
    paid: Math.max(0, paid),
    cancelReason: r.cancel_reason,
    customer: {
      id: r.customers?.id ?? "",
      name: r.customers?.name ?? "",
      whatsapp: r.customers?.whatsapp ?? "",
      marketingOptIn: r.customers?.marketing_opt_in ?? false,
    },
    address,
    buyerNote: r.buyer_note,
    adminNote: r.admin_note,
    source: r.source,
    campaign: r.campaign,
    whatsappOpenedAt: r.whatsapp_opened_at,
    events: r.order_events
      .map((e) => ({
        id: String(e.id),
        kind: e.kind,
        fromStatus: e.from_status,
        toStatus: e.to_status,
        actor: e.actor_type,
        note: e.note,
        createdAt: e.created_at,
      }))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  };
}

/** Membuang semua yang tidak boleh dilihat pembeli: nomor WA, alamat lengkap, catatan admin, riwayat internal. */
export function toBuyerOrder(o: AdminOrder): BuyerOrder {
  return {
    number: o.number,
    token: o.token,
    status: o.status,
    paymentState: o.paymentState,
    fulfillment: o.fulfillment,
    city: o.city,
    batchName: o.batchName,
    submittedAt: o.submittedAt,
    paymentDeadline: o.paymentDeadline,
    subtotal: o.subtotal,
    discount: o.discount,
    totalConfirmed: o.totalConfirmed,
    promoCode: o.promoCode,
    items: o.items.map((i) => ({ ...i, adminNote: null })),
    payments: o.payments.map((p) => ({ ...p, note: null })),
    due: o.due,
    paid: o.paid,
    cancelReason: o.cancelReason,
  };
}

/**
 * Kolom yang dibaca daftar inbox, dan hanya itu. `order_items(qty)` dan `payments(state)` ikut sebagai
 * kolom tunggal; tidak ada riwayat, foto, atau alamat.
 */
export const INBOX_SELECT =
  "id,number,status,payment_state,submitted_at,subtotal_estimated,discount_total,total_confirmed," +
  "customers(name,whatsapp),batches(name),order_items(qty),payments(state)";

export const inboxRow = z.object({
  id: z.uuid(),
  number: z.string(),
  status: z.enum(ORDER_STATUSES),
  payment_state: z.enum(PAYMENT_STATES),
  submitted_at: z.string(),
  subtotal_estimated: z.number().int(),
  discount_total: z.number().int(),
  total_confirmed: z.number().int().nullable(),
  customers: one(z.object({ name: z.string(), whatsapp: z.string() })),
  batches: one(z.object({ name: z.string() })),
  order_items: z.array(z.object({ qty: z.number().int() })),
  payments: z.array(z.object({ state: z.string() })),
});

export function toInboxRow(r: z.infer<typeof inboxRow>): InboxOrder {
  return {
    id: r.id,
    number: r.number,
    status: r.status,
    paymentState: r.payment_state,
    batchName: r.batches?.name ?? null,
    submittedAt: r.submitted_at,
    due: orderDue({
      totalConfirmed: r.total_confirmed,
      subtotal: r.subtotal_estimated,
      discount: r.discount_total,
    }),
    itemCount: r.order_items.reduce((s, i) => s + i.qty, 0),
    payments: r.payments,
    customer: { name: r.customers?.name ?? "", whatsapp: r.customers?.whatsapp ?? "" },
  };
}
