import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MarketingManager } from "@/components/admin/marketing-manager";
import { PageHead } from "@/components/admin/page-head";
import { listAdminModules } from "@/lib/admin/marketing";
import { MODULE_KINDS, MODULE_LABELS, isModuleKind } from "@/lib/admin/marketing-fields";
import { requireAdmin } from "@/lib/admin/session";
import { listProducts } from "@/lib/queries/products";
import { parseCatalogFilters } from "@/lib/schemas/filters";

export const metadata: Metadata = { title: "Marketing", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminMarketingPage({
  params,
}: {
  params: Promise<{ kind: string }>;
}) {
  const { kind } = await params;
  if (!isModuleKind(kind)) notFound();
  await requireAdmin(["owner", "editor"]);
  // Dua query yang tidak saling bergantung: jalan bersamaan, bukan berurutan.
  const [rows, productList] = await Promise.all([
    listAdminModules(kind),
    kind === "hero" ? listProducts(parseCatalogFilters({})) : null,
  ]);
  const products = (productList?.items ?? [])
    .filter((p) => p.status === "available")
    .map((p) => ({ id: p.id, name: `${p.brand.name} ${p.name}` }));

  return (
    <>
      <PageHead eyebrow="Marketing" title="Konten beranda dan /bio" italic="beranda" />
      <nav aria-label="Jenis konten" className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {MODULE_KINDS.map((k) => (
          <Link
            key={k}
            href={`/admin/marketing/${k}`}
            aria-current={k === kind ? "page" : undefined}
            className={`rounded-pill inline-flex h-11 items-center border px-4 text-[13px] font-semibold whitespace-nowrap ${k === kind ? "border-ink bg-ink text-white" : "border-line-strong hover:bg-bone"}`}
          >
            {MODULE_LABELS[k].plural}
          </Link>
        ))}
      </nav>
      <MarketingManager kind={kind} rows={rows} products={products} />
    </>
  );
}
