import "server-only";
import { fixturesEnabled } from "../fixtures";
import { fixtureOrders } from "../fixtures/orders";
import {
  fixtureBatchCounts,
  fixtureBatches,
  fixtureCustomers,
  fixturePromoCodes,
  fixtureShoppingLines,
} from "../fixtures/f3-admin";
import type {
  AdminBatch,
  AdminCustomer,
  AdminPromoCode,
  BatchOrderCounts,
  BatchStatus,
  CustomerOrderRow,
} from "../orders/admin-types";
import { orderDue } from "../orders/types";
import type { OrderStatus, PaymentState } from "../orders/status";
import type { ShoppingLine } from "../orders/shopping-list";
import { createServerSupabase } from "../supabase/server";

const DEAD = ["cancelled", "rejected"];

export async function listAdminBatches(): Promise<AdminBatch[]> {
  if (fixturesEnabled()) return fixtureBatches;
  const db = await createServerSupabase();
  const [{ data: batches, error }, { data: orders }] = await Promise.all([
    db.from("batches").select("*").order("opens_at", { ascending: false }),
    db
      .from("orders")
      .select("batch_id, status, subtotal_estimated, discount_total, total_confirmed"),
  ]);
  if (error) throw error;
  return (batches ?? []).map((b) => {
    const mine = (orders ?? []).filter((o) => o.batch_id === b.id && !DEAD.includes(o.status));
    return {
      id: b.id,
      name: b.name,
      status: b.status as BatchStatus,
      opensAt: b.opens_at,
      closesAt: b.closes_at,
      visitDate: b.visit_date,
      note: b.note,
      orders: mine.length,
      estimate: mine.reduce(
        (s, o) => s + (o.total_confirmed ?? o.subtotal_estimated - o.discount_total),
        0,
      ),
    };
  });
}

export async function getAdminBatch(
  id: string,
): Promise<{ batch: AdminBatch; counts: BatchOrderCounts; lines: ShoppingLine[] } | null> {
  if (fixturesEnabled()) {
    const batch = fixtureBatches.find((b) => b.id === id);
    return batch ? { batch, counts: fixtureBatchCounts, lines: fixtureShoppingLines } : null;
  }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = await createServerSupabase();
  const { data: b } = await db.from("batches").select("*").eq("id", id).maybeSingle();
  if (!b) return null;
  const { data: orders } = await db
    .from("orders")
    .select(
      "status, subtotal_estimated, discount_total, total_confirmed, order_items ( brand_name, product_name, color, size_label, qty, state )",
    )
    .eq("batch_id", id);
  const live = (orders ?? []).filter((o) => !DEAD.includes(o.status));
  const lines: ShoppingLine[] = live.flatMap((o) =>
    (o.order_items ?? [])
      .filter((i) => i.state !== "unavailable" && i.state !== "cancelled")
      .map((i) => ({
        brand: i.brand_name,
        name: i.product_name,
        color: i.color,
        size: i.size_label,
        qty: i.qty,
      })),
  );
  const estimate = live.reduce(
    (s, o) => s + (o.total_confirmed ?? o.subtotal_estimated - o.discount_total),
    0,
  );
  return {
    batch: {
      id: b.id,
      name: b.name,
      status: b.status as BatchStatus,
      opensAt: b.opens_at,
      closesAt: b.closes_at,
      visitDate: b.visit_date,
      note: b.note,
      orders: live.length,
      estimate,
    },
    counts: {
      total: live.length,
      unchecked: live.filter((o) => o.status === "submitted").length,
      awaitingPayment: live.filter((o) => o.status === "awaiting_payment").length,
      estimate,
    },
    lines,
  };
}

const customerOf = (c: Record<string, unknown>, credit: number): AdminCustomer => ({
  id: String(c.id),
  name: String(c.name),
  whatsapp: String(c.whatsapp),
  marketingOptIn: Boolean(c.marketing_opt_in),
  consentAt: String(c.consent_at),
  consentVersion: String(c.consent_version),
  anonymizedAt: (c.anonymized_at as string | null) ?? null,
  ordersCount: Number(c.orders_count),
  totalConfirmed: Number(c.total_confirmed),
  firstOrderAt: (c.first_order_at as string | null) ?? null,
  lastOrderAt: (c.last_order_at as string | null) ?? null,
  createdAt: String(c.created_at),
  credit,
});

export async function listAdminCustomers(q = ""): Promise<AdminCustomer[]> {
  const needle = q.trim().toLowerCase();
  if (fixturesEnabled()) {
    const digits = needle.replace(/\D/g, "");
    return fixtureCustomers.filter(
      (c) =>
        !needle ||
        c.name.toLowerCase().includes(needle) ||
        (digits.length >= 4 && c.whatsapp.includes(digits.replace(/^0/, "").replace(/^62/, ""))),
    );
  }
  const { data, error } = await (
    await createServerSupabase()
  )
    .from("customers")
    .select("*")
    .order("last_order_at", { ascending: false, nullsFirst: false })
    .limit(300);
  if (error) throw error;
  const rows = (data ?? []).map((c) => customerOf(c, 0));
  const digits = needle.replace(/\D/g, "");
  return rows.filter(
    (c) =>
      !needle ||
      c.name.toLowerCase().includes(needle) ||
      (digits.length >= 4 && c.whatsapp.includes(digits.replace(/^0/, "").replace(/^62/, ""))),
  );
}

export async function getAdminCustomer(
  id: string,
): Promise<{ customer: AdminCustomer; orders: CustomerOrderRow[] } | null> {
  if (fixturesEnabled()) {
    const customer = fixtureCustomers.find((c) => c.id === id);
    if (!customer) return null;
    const orders = fixtureOrders
      .filter((o) => o.customer.id === id)
      .map((o) => ({
        id: o.id,
        number: o.number,
        submittedAt: o.submittedAt,
        due: o.due,
        status: o.status,
        paymentState: o.paymentState,
      }));
    return { customer, orders };
  }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = await createServerSupabase();
  const { data: c } = await db.from("customers").select("*").eq("id", id).maybeSingle();
  if (!c) return null;
  const { data: orders } = await db
    .from("orders")
    .select(
      "id, number, submitted_at, status, payment_state, subtotal_estimated, discount_total, total_confirmed, payments ( kind, amount, state )",
    )
    .eq("customer_id", id)
    .order("submitted_at", { ascending: false });
  const credit = (orders ?? [])
    .flatMap((o) => o.payments ?? [])
    .filter((p) => p.kind === "credit" && p.state === "verified")
    .reduce((s, p) => s + p.amount, 0);
  return {
    customer: customerOf(c, credit),
    orders: (orders ?? []).map((o) => ({
      id: o.id,
      number: o.number,
      submittedAt: o.submitted_at,
      due: orderDue({
        totalConfirmed: o.total_confirmed,
        subtotal: o.subtotal_estimated,
        discount: o.discount_total,
      }),
      status: o.status as OrderStatus,
      paymentState: o.payment_state as PaymentState,
    })),
  };
}

export async function listAdminPromoCodes(): Promise<AdminPromoCode[]> {
  if (fixturesEnabled()) return fixturePromoCodes;
  const { data, error } = await (
    await createServerSupabase()
  )
    .from("promo_codes")
    .select(
      "id, code, promotion_id, max_uses, used_count, per_customer_limit, starts_at, ends_at, is_active, promotions ( kind, value, min_subtotal )",
    )
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).flatMap((r) => {
    const p = Array.isArray(r.promotions) ? r.promotions[0] : r.promotions;
    if (!p) return [];
    return [
      {
        id: r.id,
        code: r.code,
        promotionId: r.promotion_id,
        kind: p.kind,
        value: p.value,
        minSubtotal: p.min_subtotal,
        maxUses: r.max_uses,
        usedCount: r.used_count,
        perCustomerLimit: r.per_customer_limit,
        startsAt: r.starts_at,
        endsAt: r.ends_at,
        isActive: r.is_active,
      } satisfies AdminPromoCode,
    ];
  });
}
