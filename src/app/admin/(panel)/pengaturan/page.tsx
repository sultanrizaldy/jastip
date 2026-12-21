import type { Metadata } from "next";
import { PageHead } from "@/components/admin/page-head";
import { SettingsForm } from "@/components/admin/settings-form";
import { getAdminSettings } from "@/lib/admin/content";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Pengaturan toko", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requireAdmin(["owner", "editor"]);
  const initial = await getAdminSettings();
  return (
    <>
      <PageHead eyebrow="Pengaturan" title="Toko dan sosial" italic="sosial" />
      <SettingsForm initial={initial} />
    </>
  );
}
