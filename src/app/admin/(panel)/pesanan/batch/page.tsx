import type { Metadata } from "next";
import { BatchesManager } from "@/components/admin/batches-manager";
import { PageHead } from "@/components/admin/page-head";
import { requireAdmin } from "@/lib/admin/session";
import { listAdminBatches } from "@/lib/queries/admin-f3";

export const metadata: Metadata = { title: "Batch", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminBatchesPage() {
  await requireAdmin(["owner", "editor", "cashier"]);
  return (
    <>
      <PageHead eyebrow="Pesanan" title="Batch belanja" italic="belanja" />
      <BatchesManager rows={await listAdminBatches()} />
    </>
  );
}
