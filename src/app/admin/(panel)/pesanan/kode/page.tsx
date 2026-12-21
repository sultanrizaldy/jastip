import type { Metadata } from "next";
import { PageHead } from "@/components/admin/page-head";
import { PromoCodesManager } from "@/components/admin/promo-codes-manager";
import { requireAdmin } from "@/lib/admin/session";
import { listAdminPromoCodes } from "@/lib/queries/admin-f3";

export const metadata: Metadata = { title: "Kode promo", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminPromoCodesPage() {
  await requireAdmin(["owner", "editor"]);
  // Taken here so the client component renders purely.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  return (
    <>
      <PageHead eyebrow="Pesanan" title="Kode promo" italic="promo" />
      <PromoCodesManager rows={await listAdminPromoCodes()} now={now} />
    </>
  );
}
