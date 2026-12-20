import type { Metadata } from "next";
import { PageHead } from "@/components/admin/page-head";
import { ProductForm } from "@/components/admin/product-form";
import { listBrands, listCategories } from "@/lib/queries/taxonomy";

export const metadata: Metadata = { title: "Tambah produk", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  const [brands, categories] = await Promise.all([listBrands(), listCategories()]);
  return (
    <>
      <PageHead eyebrow="Katalog" title="Tambah produk" italic="produk" />
      <ProductForm product={null} brands={brands} categories={categories} />
    </>
  );
}
