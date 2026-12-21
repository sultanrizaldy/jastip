import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderDetail } from "@/components/admin/order-detail";
import { requireAdmin } from "@/lib/admin/session";
import { getAdminOrder } from "@/lib/queries/admin-orders";

export const metadata: Metadata = { title: "Detail pesanan", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdmin(["owner", "editor", "cashier"]);
  const { id } = await params;
  const order = await getAdminOrder(id);
  if (!order) notFound();
  // Computed here so the client component stays pure.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const overdue =
    order.status === "awaiting_payment" &&
    order.paymentDeadline !== null &&
    new Date(order.paymentDeadline).getTime() < now;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return (
    <>
      <Link
        href="/admin/pesanan"
        className="text-muted hover:text-ink mb-4 inline-flex min-h-11 items-center text-[13px] font-bold tracking-[0.1em] uppercase"
      >
        ← Semua pesanan
      </Link>
      <OrderDetail
        order={order}
        siteUrl={siteUrl}
        canEdit={session.role !== "editor"}
        overdue={overdue}
      />
    </>
  );
}
