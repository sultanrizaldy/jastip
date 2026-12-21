import type { Metadata } from "next";
import { PageHead } from "@/components/admin/page-head";
import { PaymentSettingsForm } from "@/components/admin/payment-settings-form";
import { requireAdmin } from "@/lib/admin/session";
import { getPaymentInstructions } from "@/lib/queries/orders";

export const metadata: Metadata = { title: "Pengaturan pembayaran", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminPaymentSettingsPage() {
  await requireAdmin(["owner"]);
  return (
    <>
      <PageHead eyebrow="Pengaturan" title="Pembayaran" italic="Pembayaran" />
      <PaymentSettingsForm initial={await getPaymentInstructions()} />
    </>
  );
}
