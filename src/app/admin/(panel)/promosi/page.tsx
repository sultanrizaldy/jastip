import type { Metadata } from "next";
import { PageHead } from "@/components/admin/page-head";
import { PromotionsManager, type ScopeOptions } from "@/components/admin/promotions-manager";
import { listAdminPromotions, loadCatalogForImpact } from "@/lib/admin/promotions";
import { requireAdmin } from "@/lib/admin/session";
import { listCollections } from "@/lib/queries/collections";
import { listBrands, listCategories } from "@/lib/queries/taxonomy";

export const metadata: Metadata = { title: "Promosi", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminPromotionsPage() {
  await requireAdmin(["owner", "editor"]);
  const [rows, brands, categories, collections, catalog] = await Promise.all([
    listAdminPromotions(),
    listBrands(),
    listCategories(),
    listCollections(),
    loadCatalogForImpact(),
  ]);
  const options: ScopeOptions = {
    brand: brands.map((b) => ({ id: b.id, label: b.name })),
    category: categories.map((c) => ({ id: c.id, label: c.name })),
    collection: collections
      .filter((c) => c.kind === "manual")
      .map((c) => ({ id: c.id, label: c.title })),
    product: catalog
      .filter((p) => p.status === "available" || p.status === "sold_out")
      .map((p) => ({ id: p.id, label: `${p.brand.name} ${p.name}` })),
  };
  return (
    <>
      <PageHead eyebrow="Marketing" title="Promosi harga" italic="harga" />
      <PromotionsManager rows={rows} options={options} />
    </>
  );
}
