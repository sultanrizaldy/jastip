import type { AdminOrder } from "./types";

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

export function tabOf(o: Pick<AdminOrder, "status" | "payments">): OrderTab {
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

export function countByTab(orders: readonly AdminOrder[]): Record<OrderTab, number> {
  const out = Object.fromEntries(ORDER_TABS.map((t) => [t.key, 0])) as Record<OrderTab, number>;
  for (const o of orders) out[tabOf(o)] += 1;
  return out;
}

/** Cari berdasarkan nomor, nama, atau nomor WhatsApp (angka saja, 0 atau 62 di depan sama saja). */
export function matchesQuery(o: AdminOrder, q: string): boolean {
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
