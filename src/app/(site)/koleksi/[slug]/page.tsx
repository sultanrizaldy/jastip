import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryChips } from "@/components/catalog/category-chips";
import { ProductGrid } from "@/components/catalog/product-grid";
import { SortSelect } from "@/components/catalog/sort-select";
import { CountdownBoxes } from "@/components/marketing/countdown";
import { EmptyState } from "@/components/states/empty-state";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { ButtonLink } from "@/components/ui/button";
import { IconArrowRight } from "@/components/ui/icons";
import { buildWaUrl } from "@/lib/whatsapp";
import {
  applyCollectionView,
  getCollection,
  listCollectionItems,
  listCollections,
} from "@/lib/queries/collections";
import { getPublicSettings } from "@/lib/queries/settings";
import { PAGE_SIZE, parseCatalogFilters, serializeCatalogFilters } from "@/lib/schemas/filters";

type Params = Promise<{ slug: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const c = await getCollection((await params).slug);
  if (!c) return { title: "Koleksi tidak ditemukan", robots: { index: false } };
  return {
    title: c.seoTitle ?? c.title,
    description: c.seoDescription ?? c.subtitle ?? `Koleksi ${c.title} dari jasa titip JPO.`,
    alternates: { canonical: `/koleksi/${c.slug}` },
  };
}

export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { slug } = await params;
  const collection = await getCollection(slug);
  if (!collection) notFound();

  const raw = parseCatalogFilters(await searchParams);
  const category = raw.category?.slice(0, 1);
  const all = await listCollectionItems(collection);
  const shown = applyCollectionView(all, { category, sort: raw.sort });
  const visible = shown.slice(0, raw.page * PAGE_SIZE);
  const remaining = shown.length - visible.length;

  const base = `/koleksi/${collection.slug}`;
  const href = (next: { category?: string[]; page?: number }) => {
    const qs = serializeCatalogFilters({ sort: raw.sort, category, ...next });
    return qs ? `${base}?${qs}` : base;
  };

  // Chip kategori hanya yang ada isinya di koleksi ini.
  const cats = new Map<string, string>();
  for (const p of all) cats.set(p.category.slug, p.category.name);
  const bestSave = all.reduce((m, p) => Math.max(m, p.price.savePct ?? 0), 0);

  const [others, settings] = await Promise.all([listCollections(), getPublicSettings()]);
  const otherCollections = others.filter((c) => c.slug !== collection.slug).slice(0, 3);
  const ask = buildWaUrl(
    settings.whatsapp.number,
    `Halo admin, aku lihat koleksi ${collection.title}`,
  );

  return (
    <div>
      <section className="bg-blush">
        <div className="mx-auto max-w-[1440px] px-[var(--gutter)] py-8 md:py-14">
          <Breadcrumb
            items={[
              { label: "Home", href: "/" },
              { label: "Koleksi", href: "/katalog" },
              { label: collection.title },
            ]}
          />
          <div className="mt-6 grid items-end gap-8 md:grid-cols-[1fr_auto]">
            <div>
              <h1 className="font-display text-[56px] leading-[0.92] font-semibold md:text-[112px]">
                {collection.title}
              </h1>
              {collection.subtitle ? (
                <p className="mt-4 max-w-[560px] text-[16px] leading-relaxed text-[#3E3338]">
                  {collection.subtitle}
                </p>
              ) : null}
              {bestSave > 0 ? (
                <p className="bg-ink mt-6 inline-block rounded-full px-4 py-2 text-[12px] font-bold tracking-[0.14em] text-white uppercase">
                  Up to {bestSave}% off
                </p>
              ) : null}
            </div>
            {collection.endsAt ? (
              <div className="bg-ink w-fit rounded-[28px] p-5 text-white">
                <p className="mb-3 text-[11px] font-bold tracking-[0.14em] uppercase">
                  Koleksi berakhir dalam
                </p>
                <CountdownBoxes to={collection.endsAt} />
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-[var(--gutter)] py-8 md:py-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CategoryChips
            items={[...cats].map(([s, name]) => ({ slug: s, name }))}
            activeSlug={category?.[0]}
            hrefFor={(s) => href({ category: s ? [s] : undefined, page: 1 })}
          />
          <SortSelect filters={{ ...raw, category }} basePath={base} />
        </div>
        <p className="text-muted mt-4 mb-6 text-[14px]" aria-live="polite">
          Showing {visible.length} of {shown.length}
        </p>

        <h2 className="sr-only">Daftar barang {collection.title}</h2>
        {visible.length === 0 ? (
          <EmptyState
            title="Belum ada barang"
            accent="di koleksi ini"
            action={<ButtonLink href="/katalog">Lihat semua</ButtonLink>}
          >
            Barang untuk koleksi ini sedang disiapkan. Tanya admin kalau kamu cari sesuatu.
          </EmptyState>
        ) : (
          <>
            <ProductGrid products={visible} />
            <div className="mt-8 flex justify-center">
              <ButtonLink href={ask} external variant="outline">
                Tanya admin soal koleksi ini
              </ButtonLink>
            </div>
          </>
        )}

        {remaining > 0 ? (
          <div className="mt-12 flex flex-col items-center gap-3">
            <p className="text-muted text-[13px]">
              You’ve seen {visible.length} of {shown.length}
            </p>
            <ButtonLink variant="outline" href={href({ page: raw.page + 1 })}>
              Load {Math.min(PAGE_SIZE, remaining)} more
            </ButtonLink>
          </div>
        ) : null}

        {otherCollections.length > 0 ? (
          <section className="mt-16" aria-label="Koleksi lain">
            <h2 className="font-display text-[34px] leading-none font-semibold md:text-[48px]">
              Koleksi lain
            </h2>
            <ul className="mt-6 grid gap-3 md:grid-cols-3">
              {otherCollections.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/koleksi/${c.slug}`}
                    className="bg-lav hover:bg-bone flex min-h-[120px] items-end justify-between rounded-[28px] p-6 transition-colors duration-[var(--dur-fast)]"
                  >
                    <span className="font-display text-[30px] leading-none font-semibold">
                      {c.title}
                    </span>
                    <IconArrowRight size={20} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}
