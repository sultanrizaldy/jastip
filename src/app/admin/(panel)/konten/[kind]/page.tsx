import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FaqManager } from "@/components/admin/faq-manager";
import { PageHead } from "@/components/admin/page-head";
import { PagesManager } from "@/components/admin/pages-manager";
import { listAdminFaqs, listAdminPages } from "@/lib/admin/content";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Konten", robots: { index: false } };
export const dynamic = "force-dynamic";

const TABS = [
  { kind: "faq", label: "FAQ" },
  { kind: "halaman", label: "Halaman statis" },
] as const;

export default async function AdminContentPage({ params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  if (kind !== "faq" && kind !== "halaman") notFound();
  const session = await requireAdmin(["owner", "editor"]);
  return (
    <>
      <PageHead eyebrow="Konten" title="FAQ dan halaman" italic="halaman" />
      <nav aria-label="Jenis konten" className="mb-5 flex gap-2">
        {TABS.map((t) => (
          <Link
            key={t.kind}
            href={`/admin/konten/${t.kind}`}
            aria-current={t.kind === kind ? "page" : undefined}
            className={`rounded-pill inline-flex h-11 items-center border px-4 text-[13px] font-semibold ${t.kind === kind ? "border-ink bg-ink text-white" : "border-line-strong hover:bg-bone"}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {kind === "faq" ? (
        <FaqManager rows={await listAdminFaqs()} />
      ) : (
        <PagesManager rows={await listAdminPages()} isOwner={session.role === "owner"} />
      )}
    </>
  );
}
