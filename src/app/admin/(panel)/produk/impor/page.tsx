import type { Metadata } from "next";
import { ImportPanel } from "@/components/admin/import-panel";
import { PageHead } from "@/components/admin/page-head";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Impor dan ekspor", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ImportPage() {
  await requireAdmin(["owner", "editor"]);
  return (
    <>
      <PageHead eyebrow="Katalog" title="Impor dan ekspor" italic="ekspor" />
      <ImportPanel />
    </>
  );
}
