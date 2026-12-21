import type { Metadata } from "next";
import Link from "next/link";
import { FilterPanel } from "@/components/catalog/filter-panel";
import { FilterSheet } from "@/components/catalog/filter-sheet";
import { ProductGrid } from "@/components/catalog/product-grid";
import { SortSelect } from "@/components/catalog/sort-select";
import { EmptyState } from "@/components/states/empty-state";
import { ButtonLink } from "@/components/ui/button";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { IconClose } from "@/components/ui/icons";
import { listProducts, type ProductCardData } from "@/lib/queries/products";
import { listBrands, listCategories } from "@/lib/queries/taxonomy";
import {
  PAGE_SIZE,
  parseCatalogFilters,
  serializeCatalogFilters,
  type CatalogFilters,
} from "@/lib/schemas/filters";
import { formatRupiah } from "@/lib/format";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const f = parseCatalogFilters(await searchParams);
  // Halaman hasil filter dan pencarian tidak diindeks; hanya /katalog polos.
  const filtered = Boolean(
    f.q ||
    f.brand ||
    f.category ||
    f.size ||
    f.min !== undefined ||
    f.max !== undefined ||
    f.sort !== "new" ||
    f.page > 1,
  );
  return {
    title: "Katalog",
    description: "Semua barang jastip dari Jakarta Premium Outlet.",
    alternates: { canonical: "/katalog" },
    robots: filtered ? { index: false, follow: true } : undefined,
  };
}

const href = (f: Partial<CatalogFilters>) => {
  const qs = serializeCatalogFilters(f);
  return qs ? `/katalog?${qs}` : "/katalog";
};

export default async function CatalogPage({ searchParams }: { searchParams: SearchParams }) {
  const filters = parseCatalogFilters(await searchParams);
  const [categories, brands] = await Promise.all([listCategories(), listBrands()]);

  // "Load more": halaman 1..n digabung, sehingga URL bisa dibagikan dan footer tetap terjangkau.
  const pages = await Promise.all(
    Array.from({ length: filters.page }, (_, i) => listProducts({ ...filters, page: i + 1 })),
  );
  const first = pages[0]!;
  const items: ProductCardData[] = pages.flatMap((p) => p.items);
  const total = first.total;
  const remaining = total - items.length;

  const chips: { label: string; remove: Partial<CatalogFilters> }[] = [];
  if (filters.q) chips.push({ label: `“${filters.q}”`, remove: { q: undefined } });
  for (const slug of filters.category ?? [])
    chips.push({
      label: categories.find((c) => c.slug === slug)?.name ?? slug,
      remove: { category: filters.category!.filter((s) => s !== slug) },
    });
  for (const slug of filters.brand ?? [])
    chips.push({
      label: brands.find((b) => b.slug === slug)?.name ?? slug,
      remove: { brand: filters.brand!.filter((s) => s !== slug) },
    });
  for (const size of filters.size ?? [])
    chips.push({
      label: `Size ${size}`,
      remove: { size: filters.size!.filter((s) => s !== size) },
    });
  if (filters.min !== undefined || filters.max !== undefined)
    chips.push({
      label:
        filters.min !== undefined && filters.max !== undefined
          ? `${formatRupiah(filters.min)} – ${formatRupiah(filters.max)}`
          : filters.min !== undefined
            ? `≥ ${formatRupiah(filters.min)}`
            : `≤ ${formatRupiah(filters.max!)}`,
      remove: { min: undefined, max: undefined },
    });

  const facets = {
    categories: categories.map((c) => ({ slug: c.slug, name: c.name })),
    brands: brands.map((b) => ({ slug: b.slug, name: b.name })),
  };
  const title = filters.q
    ? `Hasil untuk “${filters.q}”`
    : filters.category?.length === 1
      ? (categories.find((c) => c.slug === filters.category![0])?.name ?? "Katalog")
      : "Katalog";

  return (
    <div className="mx-auto max-w-[1440px] px-[var(--gutter)] py-8 md:py-12">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: title }]} />
      <h1 className="font-display mt-4 text-[44px] leading-none font-semibold md:text-[72px]">
        {title}
      </h1>

      <div className="mt-8 grid gap-10 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block" aria-label="Filter">
          <h2 className="sr-only">Filter</h2>
          <FilterPanel filters={filters} categories={facets.categories} brands={facets.brands} />
        </aside>

        <div>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-muted text-[14px]" aria-live="polite">
              Showing {items.length} of {total}
            </p>
            <div className="flex items-center gap-3">
              <FilterSheet
                filters={filters}
                categories={facets.categories}
                brands={facets.brands}
                total={total}
                activeCount={chips.length}
              />
              <SortSelect filters={filters} />
            </div>
          </div>

          {chips.length > 0 ? (
            <ul className="mb-6 flex flex-wrap items-center gap-2">
              {chips.map((c) => (
                <li key={c.label}>
                  <Link
                    href={href({ ...filters, ...c.remove, page: 1 })}
                    className="rounded-pill border-ink inline-flex h-11 items-center gap-2 border px-4 text-[13px] font-semibold"
                    aria-label={`Hapus filter ${c.label}`}
                  >
                    {c.label}
                    <IconClose size={14} />
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href={href({ sort: filters.sort })}
                  className="text-rasp inline-flex min-h-11 items-center text-[13px] font-semibold underline underline-offset-4"
                >
                  Clear all
                </Link>
              </li>
            </ul>
          ) : null}

          <h2 className="sr-only">Daftar barang</h2>
          {items.length === 0 ? (
            <EmptyState
              title="Belum ketemu"
              accent="yang kamu cari"
              action={<ButtonLink href="/katalog">Lihat semua</ButtonLink>}
            >
              Coba kata lain atau kurangi filter. Kalau barangnya belum ada, tanya admin: bisa
              dicarikan.
            </EmptyState>
          ) : (
            <ProductGrid products={items} className="min-[1600px]:grid-cols-4 xl:grid-cols-3" />
          )}

          {remaining > 0 ? (
            <div className="mt-12 flex flex-col items-center gap-3">
              <p className="text-muted text-[13px]">
                You’ve seen {items.length} of {total}
              </p>
              <ButtonLink variant="outline" href={href({ ...filters, page: filters.page + 1 })}>
                Load {Math.min(PAGE_SIZE, remaining)} more
              </ButtonLink>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
