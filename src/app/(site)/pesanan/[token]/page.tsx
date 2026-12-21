import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderView } from "@/components/order/order-view";
import { getBuyerOrder, getPaymentInstructions } from "@/lib/queries/orders";
import { getPublicSettings } from "@/lib/queries/settings";

// Tautan rahasia: tidak diindeks, tidak di-cache, selalu status terbaru.
export const metadata: Metadata = {
  title: "Status pesanan",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function OrderStatusPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const order = await getBuyerOrder(token);
  if (!order) notFound();
  const [pay, settings] = await Promise.all([getPaymentInstructions(), getPublicSettings()]);
  return <OrderView order={order} pay={pay} waNumber={settings.whatsapp.number} />;
}
