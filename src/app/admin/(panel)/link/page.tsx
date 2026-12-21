import type { Metadata } from "next";
import { PageHead } from "@/components/admin/page-head";
import { UtmLinksManager } from "@/components/admin/utm-links-manager";
import { listAdminUtmLinks } from "@/lib/admin/utm-links";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Link kampanye", robots: { index: false } };
export const dynamic = "force-dynamic";

const DESTINATIONS = [
  { value: "/", label: "Beranda" },
  { value: "/katalog", label: "Katalog" },
  { value: "/bio", label: "Halaman bio" },
  { value: "/faq", label: "FAQ" },
  { value: "/tersimpan", label: "Tersimpan" },
];

export default async function AdminLinksPage() {
  await requireAdmin(["owner", "editor"]);
  const rows = await listAdminUtmLinks();
  return (
    <>
      <PageHead eyebrow="Marketing" title="Link kampanye" italic="kampanye" />
      <UtmLinksManager rows={rows} destinations={DESTINATIONS} />
    </>
  );
}
