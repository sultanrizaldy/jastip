import type {
  AdminBatch,
  AdminCustomer,
  AdminPromoCode,
  BatchOrderCounts,
} from "../orders/admin-types";
import type { ShoppingLine } from "../orders/shopping-list";

/** Data contoh untuk layar admin F3 saat `JASTIP_FIXTURES=1`. Nama, angka, dan tanggal hanya contoh. */
export const fixtureBatches: AdminBatch[] = [
  {
    id: "fx-batch-12",
    name: "Batch 12",
    status: "open",
    opensAt: "2026-12-12T02:00:00.000Z",
    closesAt: "2027-12-26T11:00:00.000Z",
    visitDate: "2027-12-27",
    note: "Barang diserahkan paling lambat 3 hari setelah belanja.",
    orders: 14,
    estimate: 18_940_000,
  },
  {
    id: "fx-batch-13",
    name: "Batch 13",
    status: "planned",
    opensAt: "2027-12-28T02:00:00.000Z",
    closesAt: "2028-01-09T11:00:00.000Z",
    visitDate: "2028-01-10",
    note: null,
    orders: 0,
    estimate: 0,
  },
  {
    id: "fx-batch-11",
    name: "Batch 11",
    status: "done",
    opensAt: "2026-11-28T02:00:00.000Z",
    closesAt: "2026-12-12T11:00:00.000Z",
    visitDate: "2026-12-13",
    note: null,
    orders: 22,
    estimate: 31_450_000,
  },
  {
    id: "fx-batch-10",
    name: "Batch 10",
    status: "done",
    opensAt: "2026-11-14T02:00:00.000Z",
    closesAt: "2026-11-28T11:00:00.000Z",
    visitDate: null,
    note: null,
    orders: 19,
    estimate: 24_800_000,
  },
];

export const fixtureBatchCounts: BatchOrderCounts = {
  total: 14,
  unchecked: 3,
  awaitingPayment: 5,
  estimate: 18_940_000,
};

export const fixtureShoppingLines: ShoppingLine[] = [
  { brand: "Adidas", name: "Campus 00s", color: "Green", size: "40", qty: 2 },
  { brand: "Adidas", name: "Campus 00s", color: "Green", size: "41", qty: 1 },
  { brand: "Adidas", name: "Superstar Messi", color: "Light Pink", size: "39", qty: 2 },
  { brand: "Nike", name: "Dunk Low", color: "Panda", size: "38", qty: 1 },
];

const cust = (
  n: number,
  name: string,
  wa: string,
  optIn: boolean,
  orders: number,
  total: number,
  last: string,
): AdminCustomer => ({
  id: `fx-cust-${n}`,
  name,
  whatsapp: wa,
  marketingOptIn: optIn,
  consentAt: "2026-11-14T03:00:00.000Z",
  consentVersion: "v1",
  anonymizedAt: null,
  ordersCount: orders,
  totalConfirmed: total,
  firstOrderAt: "2026-11-14T03:00:00.000Z",
  lastOrderAt: last,
  createdAt: "2026-11-14T03:00:00.000Z",
  credit: 0,
});

export const fixtureCustomers: AdminCustomer[] = [
  cust(1, "Rani Wulandari", "6281234567890", true, 3, 5_100_000, "2026-12-20T02:10:00.000Z"),
  cust(2, "Dinda Pratiwi", "6285712342210", false, 1, 950_000, "2026-12-19T05:00:00.000Z"),
  cust(3, "Sari Anggraini", "6281300000045", true, 5, 9_800_000, "2026-12-18T07:30:00.000Z"),
];

export const fixturePromoCodes: AdminPromoCode[] = [
  {
    id: "fx-code-1",
    code: "TAHUNBARU",
    promotionId: "fx-code-promo-1",
    kind: "price_amount_off",
    value: 100_000,
    minSubtotal: 1_500_000,
    maxUses: 50,
    usedCount: 12,
    perCustomerLimit: 1,
    startsAt: "2026-12-01T00:00:00.000Z",
    endsAt: "2027-12-31T00:00:00.000Z",
    isActive: true,
  },
  {
    id: "fx-code-2",
    code: "GRATISFEE",
    promotionId: "fx-code-promo-2",
    kind: "fee_waiver",
    value: 0,
    minSubtotal: null,
    maxUses: null,
    usedCount: 4,
    perCustomerLimit: null,
    startsAt: null,
    endsAt: null,
    isActive: true,
  },
  {
    id: "fx-code-3",
    code: "WELCOME10",
    promotionId: "fx-code-promo-3",
    kind: "price_percent_off",
    value: 10,
    minSubtotal: null,
    maxUses: 30,
    usedCount: 30,
    perCustomerLimit: 1,
    startsAt: null,
    endsAt: null,
    isActive: true,
  },
  {
    id: "fx-code-4",
    code: "NATAL",
    promotionId: "fx-code-promo-4",
    kind: "price_amount_off",
    value: 50_000,
    minSubtotal: null,
    maxUses: 100,
    usedCount: 0,
    perCustomerLimit: null,
    startsAt: "2099-12-20T00:00:00.000Z",
    endsAt: null,
    isActive: true,
  },
];
