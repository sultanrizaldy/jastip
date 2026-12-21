import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryChips } from "@/components/catalog/category-chips";
import { ProductGrid } from "@/components/catalog/product-grid";
import { SortSelect } from "@/components/catalog/sort-select";
import { EmptyState } from "@/components/states/empty-state";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { ButtonLink } from "@/components/ui/button";
import { listProducts, type ProductCardData } from "@/lib/queries/products";
import { listBrands, listCategories } from "@/lib/queries/taxonomy";
import { PAGE_SIZE, parseCatalogFilters, serializeCatalogFilters } from "@/lib/schemas/filters";

type Params = Promise<{ slug: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const brand = (await listBrands()).find((b) => b.slug === slug);
  if (!brand) return { title: "Brand tidak ditemukan", robots: { index: false } };
  return {
    title: brand.name,
    description: `Barang ${brand.name} dari Jakarta Premium Outlet lewat jasa titip.`,
    alternates: { canonical: `/brand/${brand.slug}` },
  };
}

export default async function BrandPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { slug } = await params;
  const [brands, categories] = await Promise.all([listBrands(), listCategories()]);
  const brand = brands.find((b) => b.slug === slug);
  if (!brand) notFound();

  const raw = parseCatalogFilters(await searchParams);
  const category = raw.category?.slice(0, 1);
  const filters = { sort: raw.sort, page: raw.page, category, brand: [brand.slug] };
  const base = `/brand/${brand.slug}`;
  const href = (next: Partial<typeof raw>) => {
    const qs = serializeCatalogFilters({
      sort: raw.sort,
      category,
      ...next,
      brand: undefined,
    });
    return qs ? `${base}?${qs}` : base;
  };

  const pages = await Promise.all(
    Array.from({ length: filters.page }, (_, i) => listProducts({ ...filters, page: i + 1 })),
  );
  const items: ProductCardData[] = pages.flatMap((p) => p.items);
  const total = pages[0]!.total;
  const remaining = total - items.length;

  return (
    <div className="mx-auto max-w-[1440px] px-[var(--gutter)] py-8 md:py-12">
      <Breadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Brand", href: "/katalog" },
          { label: brand.name },
        ]}
      />
      <h1 className="font-display mt-4 text-[64px] leading-[0.92] font-semibold md:text-[128px]">
        {brand.name}
      </h1>
      {brand.tenantNote ? (
        <p className="text-muted mt-4 max-w-[560px] text-[15px] leading-relaxed">
          {brand.tenantNote}
        </p>
      ) : null}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <CategoryChips
          items={categories.map((c) => ({ slug: c.slug, name: c.name }))}
          activeSlug={category?.[0]}
          hrefFor={(s) => href({ category: s ? [s] : undefined, page: 1 })}
        />
        <SortSelect filters={{ ...raw, brand: [brand.slug], category }} basePath={base} />
      </div>
      <p className="text-muted mt-4 mb-6 text-[14px]" aria-live="polite">
        Showing {items.length} of {total}
      </p>

      <h2 className="sr-only">Daftar barang {brand.name}</h2>
      {items.length === 0 ? (
        <EmptyState
          title="Belum ada barang"
          accent={brand.name}
          action={<ButtonLink href="/katalog">Lihat semua</ButtonLink>}
        >
          Barang {brand.name} belum tersedia di kategori ini. Tanya admin, bisa dicarikan.
        </EmptyState>
      ) : (
        <ProductGrid products={items} />
      )}

      {remaining > 0 ? (
        <div className="mt-12 flex flex-col items-center gap-3">
          <p className="text-muted text-[13px]">
            You’ve seen {items.length} of {total}
          </p>
          <ButtonLink variant="outline" href={href({ page: filters.page + 1 })}>
            Load {Math.min(PAGE_SIZE, remaining)} more
          </ButtonLink>
        </div>
      ) : null}
    </div>
  );
}
