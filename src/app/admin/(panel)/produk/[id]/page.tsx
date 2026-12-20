import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/admin/page-head";
import { ProductForm } from "@/components/admin/product-form";
import { getAdminProduct } from "@/lib/admin/products";
import { listBrands, listCategories } from "@/lib/queries/taxonomy";

export const metadata: Metadata = { title: "Ubah produk", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [product, brands, categories] = await Promise.all([
    getAdminProduct(id),
    listBrands(),
    listCategories(),
  ]);
  if (!product) notFound();
  return (
    <>
      <PageHead eyebrow="Katalog" title={product.name} />
      <ProductForm product={product} brands={brands} categories={categories} />
    </>
  );
}
