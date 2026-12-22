import "server-only";
import { fixturesEnabled } from "../fixtures";
import { fixtureOrders, findFixtureOrderById } from "../fixtures/orders";
import { toInboxOrder, type InboxOrder } from "../orders/inbox";
import {
  INBOX_SELECT,
  ORDER_SELECT,
  inboxRow,
  orderRow,
  toAdminOrder,
  toInboxRow,
} from "../orders/map";
import type { AdminOrder } from "../orders/types";
import { createServerSupabase } from "../supabase/server";

/** Berapa pesanan terbaru yang dimuat ke inbox. Pencarian dan tab bekerja di atas daftar ini. */
export const INBOX_LIMIT = 300;

/**
 * Inbox admin. Hanya kolom yang tampil di daftar (lihat `INBOX_SELECT`); pesanan lengkap dibuka lewat
 * `getAdminOrder`. Dibaca lewat sesi admin, jadi RLS tetap berlaku; tidak di-cache.
 */
export async function listAdminOrders(): Promise<InboxOrder[]> {
  if (fixturesEnabled()) return fixtureOrders.map(toInboxOrder);
  const { data, error } = await (
    await createServerSupabase()
  )
    .from("orders")
    .select(INBOX_SELECT)
    .order("submitted_at", { ascending: false })
    .limit(INBOX_LIMIT);
  if (error) throw error;
  return (data ?? []).map((r) => toInboxRow(inboxRow.parse(r)));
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
