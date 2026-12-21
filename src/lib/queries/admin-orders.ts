import "server-only";
import { fixturesEnabled } from "../fixtures";
import { fixtureOrders, findFixtureOrderById } from "../fixtures/orders";
import { ORDER_SELECT, orderRow, toAdminOrder } from "../orders/map";
import type { AdminOrder } from "../orders/types";
import { createServerSupabase } from "../supabase/server";

/** Berapa pesanan terbaru yang dimuat ke inbox. Pencarian dan tab bekerja di atas daftar ini. */
export const INBOX_LIMIT = 300;

/** Inbox admin. Dibaca lewat sesi admin, jadi RLS tetap berlaku; tidak di-cache. */
export async function listAdminOrders(): Promise<AdminOrder[]> {
  if (fixturesEnabled()) return fixtureOrders;
  const { data, error } = await (
    await createServerSupabase()
  )
    .from("orders")
    .select(ORDER_SELECT)
    .order("submitted_at", { ascending: false })
    .limit(INBOX_LIMIT);
  if (error) throw error;
  return (data ?? []).map((r) => toAdminOrder(orderRow.parse(r)));
}

export async function getAdminOrder(id: string): Promise<AdminOrder | null> {
  if (fixturesEnabled()) return findFixtureOrderById(id) ?? null;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data, error } = await (
    await createServerSupabase()
  )
    .from("orders")
    .select(ORDER_SELECT)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data ? toAdminOrder(orderRow.parse(data)) : null;
}
