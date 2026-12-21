import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { ProductGrid } from "@/components/catalog/product-grid";
import { PriceBlock, PriceBreakdown } from "@/components/catalog/price";
import type { BadgeKind } from "@/components/ui/badge";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Section, SectionHead } from "@/components/home/section";
import { BuyBox } from "@/components/product/buy-box";
import { RecentlyViewedLazy } from "@/components/catalog/recently-viewed-lazy";
import { Gallery } from "@/components/product/gallery";
import { RecordView } from "@/components/product/record-view";
import { ShareRow } from "@/components/product/share-row";
import { formatRupiah } from "@/lib/format";
import { storageUrl } from "@/lib/images";
import { getProductBySlug, getRelatedProducts, getSlugRedirect } from "@/lib/queries/products";
import { getPublicSettings } from "@/lib/queries/settings";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) return { title: "Barang tidak ditemukan", robots: { index: false } };
  const title = `${p.brand.name} ${p.name}${p.color ? ` ${p.color}` : ""}`;
  const cover = p.images[0]?.path;
  return {
    title,
    description: `${title} dari Jakarta Premium Outlet, ${formatRupiah(p.price.effective)}. Titip lewat WhatsApp, bayar setelah stok pasti.`,
    alternates: { canonical: `/produk/${p.slug}` },
    openGraph: cover
      ? {
          images: [
            {
              url: `/api/og/product/${p.slug}?format=og`,
              width: 1200,
              height: 630,
              alt: title,
            },
          ],
        }
      : undefined,
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) {
    const next = await getSlugRedirect(slug);
    if (next) permanentRedirect(`/produk/${next}`);
    notFound();
  }
  const [related, settings] = await Promise.all([
    getRelatedProducts(product, 4),
    getPublicSettings(),
  ]);
  const name = `${product.brand.name} ${product.name}`;

  const badges: { label: string; kind: BadgeKind }[] = [];
  if (product.status === "sold_out") badges.push({ label: "Sold out", kind: "soldOut" });
  else {
    if (product.price.discountPct)
      badges.push({ label: `−${product.price.discountPct}%`, kind: "off" });
    if (product.isNew) badges.push({ label: "New", kind: "new" });
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    brand: { "@type": "Brand", name: product.brand.name },
    color: product.color ?? undefined,
    image: product.images.map((i) => (i.path.startsWith("/") ? i.path : storageUrl(i.path))),
    offers: {
      "@type": "Offer",
      priceCurrency: "IDR",
      price: product.price.effective,
      availability:
        product.status === "available"
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <div className="mx-auto max-w-[1440px] px-[var(--gutter)] py-6 md:py-10">
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: product.category.name, href: `/katalog?category=${product.category.slug}` },
            { label: product.brand.name, href: `/katalog?brand=${product.brand.slug}` },
            { label: product.name },
          ]}
        />
        <div className="mt-6 grid gap-8 md:grid-cols-[1.05fr_1fr] md:gap-14">
          <div className="md:sticky md:top-28 md:self-start">
            <Gallery product={product} badges={badges} />
          </div>
          <div className="pb-24 md:pb-0">
            <p className="text-muted text-[11px] font-bold tracking-[0.14em] uppercase">
              {product.brand.name} · {product.category.name}
            </p>
            <h1 className="font-display mt-2 text-[44px] leading-[0.98] font-semibold md:text-[64px]">
              {product.name}
            </h1>
            {product.color ? <p className="text-muted mt-2 text-[15px]">{product.color}</p> : null}
            <PriceBlock price={product.price} size="lg" className="mt-6" />
            <PriceBreakdown price={product.price} className="mt-6" />
            <div className="mt-8">
              <BuyBox product={product} waNumber={settings.whatsapp.number} />
            </div>
            {settings.trustPoints.length > 0 ? (
              <ul className="mt-8 grid gap-3 sm:grid-cols-3">
                {settings.trustPoints.slice(0, 3).map((t) => (
                  <li key={t.title} className="border-line-strong rounded-md border p-4">
                    <p className="font-display text-[20px] leading-tight font-semibold">
                      {t.title}
                    </p>
                    <p className="text-muted mt-1 text-[12px]">{t.subtitle}</p>
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="mt-8">
              <ShareRow title={name} path={`/produk/${product.slug}`} slug={product.slug} />
            </div>
          </div>
        </div>
      </div>
      {related.length > 0 ? (
        <Section>
          <SectionHead title="You might also like" italic="also like" />
          <ProductGrid products={related} className="xl:grid-cols-4" />
        </Section>
      ) : null}
      <RecordView productId={product.id} />
      <RecentlyViewedLazy excludeId={product.id} />
    </>
  );
}
