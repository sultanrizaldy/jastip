import type { Metadata } from "next";
import { CollectionsManager } from "@/components/admin/collections-manager";
import { PageHead } from "@/components/admin/page-head";
import { listAdminCollections } from "@/lib/admin/collections";
import { loadCatalogForImpact } from "@/lib/admin/promotions";
import { requireAdmin } from "@/lib/admin/session";
import { listBrands, listCategories } from "@/lib/queries/taxonomy";

export const metadata: Metadata = { title: "Koleksi", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminCollectionsPage() {
  await requireAdmin(["owner", "editor"]);
  const [rows, brands, categories, catalog] = await Promise.all([
    listAdminCollections(),
    listBrands(),
    listCategories(),
    loadCatalogForImpact(),
  ]);
  return (
    <>
      <PageHead eyebrow="Marketing" title="Koleksi kampanye" italic="kampanye" />
      <CollectionsManager
        rows={rows}
        brands={brands.map((b) => ({ id: b.id, label: b.name }))}
        categories={categories.map((c) => ({ id: c.id, label: c.name }))}
        products={catalog
          .filter((p) => p.status === "available" || p.status === "sold_out")
          .map((p) => ({ id: p.id, label: `${p.brand.name} ${p.name}` }))}
      />
    </>
  );
}
