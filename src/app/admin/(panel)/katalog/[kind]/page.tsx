import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/admin/page-head";
import { TaxonomyManager } from "@/components/admin/taxonomy-manager";
import { listTaxonomy } from "@/lib/admin/taxonomy";
import { TAXONOMY_KINDS, TAXONOMY_LABELS, isTaxonomyKind } from "@/lib/schemas/taxonomy";

export const metadata: Metadata = { title: "Brand, kategori, tag", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminTaxonomyPage({ params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  if (!isTaxonomyKind(kind)) notFound();
  const rows = await listTaxonomy(kind);
  const parents = kind === "kategori" ? rows.map((r) => ({ id: r.id, name: r.name })) : [];

  return (
    <>
      <PageHead eyebrow="Katalog" title="Brand, kategori, tag" italic="kategori" />
      <nav aria-label="Jenis" className="mb-5 flex gap-2">
        {TAXONOMY_KINDS.map((k) => (
          <Link
            key={k}
            href={`/admin/katalog/${k}`}
            aria-current={k === kind ? "page" : undefined}
            className={`rounded-pill inline-flex h-11 items-center border px-4 text-[13px] font-semibold ${k === kind ? "border-ink bg-ink text-white" : "border-line-strong hover:bg-bone"}`}
          >
            {TAXONOMY_LABELS[k].plural}
          </Link>
        ))}
      </nav>
      <TaxonomyManager kind={kind} rows={rows} parents={parents} />
    </>
  );
}
