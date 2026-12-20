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
      {product.status === "available" || product.status === "sold_out" ? (
        <p className="mb-6 flex flex-wrap items-center gap-2 text-[13px]">
          <span className="text-muted font-bold tracking-[0.1em] uppercase">Kartu share</span>
          {(["story", "feed", "og"] as const).map((f) => (
            <a
              key={f}
              href={`/api/og/product/${product.slug}?format=${f}`}
              download={`${product.slug}-${f}.png`}
              className="rounded-pill border-line-strong hover:bg-bone inline-flex min-h-11 items-center border px-4 font-semibold"
            >
              {f === "story" ? "Story 9:16" : f === "feed" ? "Feed 4:5" : "Link preview"}
            </a>
          ))}
        </p>
      ) : null}
      <ProductForm product={product} brands={brands} categories={categories} />
    </>
  );
}
