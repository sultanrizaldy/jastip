import { orderDue, type AdminOrder, type OrderItemView } from "../orders/types";
import type { ItemState, OrderStatus, PaymentState } from "../orders/status";

/**
 * Pesanan contoh untuk pengembangan dan e2e tanpa Supabase. Setiap token mewakili satu keadaan halaman status.
 * Nama, nomor, dan angka hanya contoh.
 */
const P_CAMPUS = "00000000-0000-4000-8000-000000000001";
const P_SUPER = "00000000-0000-4000-8000-000000000002";

const item = (
  id: string,
  productId: string,
  name: string,
  color: string,
  size: string,
  qty: number,
  unit: number,
  state: ItemState,
  confirmed: number | null = null,
): OrderItemView => ({
  id,
  productId,
  brand: "Adidas",
  name,
  color,
  size,
  imagePath: "/dev/ph-1.svg",
  qty,
  unitPrice: unit,
  unitFee: 100_000,
  state,
  confirmedUnitPrice: confirmed,
  adminNote: null,
});

const make = (
  key: string,
  n: number,
  status: OrderStatus,
  pay: PaymentState,
  items: OrderItemView[],
  over: Partial<AdminOrder> = {},
): AdminOrder => {
  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.qty, 0);
  const o: AdminOrder = {
    id: `fx-order-${n}`,
    number: `JP-261220-${String(n).padStart(3, "0")}`,
    token: key.padEnd(22, "x").slice(0, 22),
    status,
    paymentState: pay,
    fulfillment: "pickup",
    city: null,
    batchName: "Batch 12",
    submittedAt: "2026-12-20T02:10:00.000Z",
    paymentDeadline: null,
    subtotal,
    discount: 0,
    totalConfirmed: null,
    promoCode: null,
    items,
    payments: [],
    due: subtotal,
    paid: 0,
    cancelReason: null,
    customer: {
      id: "fx-cust-1",
      name: "Rani Wulandari",
      whatsapp: "6281234567890",
      marketingOptIn: true,
    },
    address: null,
    buyerNote: null,
    adminNote: null,
    source: "instagram",
    campaign: "evergreen",
    events: [
      {
        id: `e${n}`,
        kind: "status",
        fromStatus: null,
        toStatus: "submitted",
        actor: "buyer",
        note: null,
        createdAt: "2026-12-20T02:10:00.000Z",
      },
    ],
    whatsappOpenedAt: "2026-12-20T02:10:30.000Z",
    ...over,
  };
  o.due = orderDue(o);
  return o;
};

const campus = (state: ItemState) =>
  item("i1", P_CAMPUS, "Campus 00s", "Green", "40", 2, 610_000, state);
const superstar = (state: ItemState, confirmed: number | null = null) =>
  item("i2", P_SUPER, "Superstar Messi", "Light Pink", "39", 1, 950_000, state, confirmed);

export const fixtureOrders: AdminOrder[] = [
  make("demomenunggucek", 14, "submitted", "unpaid", [campus("pending"), superstar("pending")]),
  make(
    "demohargaberubah",
    15,
    "partially_confirmed",
    "unpaid",
    [campus("confirmed"), superstar("price_changed", 1_050_000)],
    {
      totalConfirmed: 2_270_000,
    },
  ),
  make(
    "demomenunggubayar",
    16,
    "awaiting_payment",
    "unpaid",
    [campus("confirmed"), superstar("confirmed", 1_050_000)],
    {
      totalConfirmed: 2_270_000,
      paymentDeadline: "2026-12-21T11:00:00.000Z",
    },
  ),
  make(
    "demobuktiditerima",
    17,
    "awaiting_payment",
    "unpaid",
    [campus("confirmed"), superstar("confirmed", 1_050_000)],
    {
      totalConfirmed: 2_270_000,
      paymentDeadline: "2026-12-21T11:00:00.000Z",
      payments: [
        {
          id: "p1",
          kind: "payment",
          method: "bank_transfer",
          amount: 2_270_000,
          state: "submitted",
          hasProof: true,
          paidAt: null,
          rejectReason: null,
          note: null,
          createdAt: "2026-12-20T09:14:00.000Z",
        },
      ],
    },
  ),
  make(
    "demobuktiditolak",
    18,
    "awaiting_payment",
    "unpaid",
    [campus("confirmed"), superstar("confirmed", 1_050_000)],
    {
      totalConfirmed: 2_270_000,
      paymentDeadline: "2026-12-21T11:00:00.000Z",
      payments: [
        {
          id: "p2",
          kind: "payment",
          method: "bank_transfer",
          amount: 1_270_000,
          state: "rejected",
          hasProof: true,
          paidAt: null,
          rejectReason: "Nominal di bukti tidak sama dengan total.",
          note: null,
          createdAt: "2026-12-20T09:14:00.000Z",
        },
      ],
    },
  ),
  make(
    "demodibayarsebagian",
    19,
    "awaiting_payment",
    "partial",
    [campus("confirmed"), superstar("confirmed", 1_050_000)],
    {
      totalConfirmed: 2_270_000,
      paid: 1_000_000,
      payments: [
        {
          id: "p3",
          kind: "payment",
          method: "bank_transfer",
          amount: 1_000_000,
          state: "verified",
          hasProof: true,
          paidAt: "2026-12-20T09:20:00.000Z",
          rejectReason: null,
          note: "DP",
          createdAt: "2026-12-20T09:14:00.000Z",
        },
      ],
    },
  ),
  make(
    "demosiapdiambil",
    20,
    "ready",
    "paid",
    [campus("purchased"), superstar("purchased", 1_050_000)],
    {
      totalConfirmed: 2_270_000,
      paid: 2_270_000,
      city: "Alam Sutera",
    },
  ),
  make(
    "demoselesai",
    21,
    "completed",
    "paid",
    [campus("purchased"), superstar("purchased", 1_050_000)],
    {
      totalConfirmed: 2_270_000,
      paid: 2_270_000,
    },
  ),
  make("demodibatalkan", 22, "cancelled", "unpaid", [campus("pending"), superstar("pending")], {
    cancelReason: "Dibatalkan oleh pembeli",
  }),
];

export const findFixtureOrder = (token: string): AdminOrder | undefined =>
  fixtureOrders.find((o) => o.token === token);
export const findFixtureOrderById = (id: string): AdminOrder | undefined =>
  fixtureOrders.find((o) => o.id === id);
