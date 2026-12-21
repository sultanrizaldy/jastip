import Link from "next/link";
import { ProductGrid } from "@/components/catalog/product-grid";
import { CategoryTile, ShopAllTile, StepCard } from "@/components/catalog/tiles";
import { RecentlyViewedLazy } from "@/components/catalog/recently-viewed-lazy";
import { Faq } from "@/components/home/faq";
import { FollowAlong } from "@/components/home/follow-along";
import { Hero } from "@/components/home/hero";
import { HeroCarousel } from "@/components/marketing/hero-carousel";
import { HeroSlideView } from "@/components/marketing/hero-slide";
import { HighlightsRow } from "@/components/marketing/highlights-row";
import { PromoBannerView } from "@/components/marketing/promo-banner";
import { Highlights } from "@/components/home/highlights";
import { Section, SectionHead } from "@/components/home/section";
import { TrustStrip } from "@/components/home/trust-strip";
import { Reveal } from "@/components/brand/reveal";
import { getHomeMarketing } from "@/lib/queries/marketing";
import { getShelf, listProducts } from "@/lib/queries/products";
import { listFaqs } from "@/lib/queries/pages";
import { getPublicSettings } from "@/lib/queries/settings";
import { listBrands, listCategories } from "@/lib/queries/taxonomy";
import { parseCatalogFilters } from "@/lib/schemas/filters";

export default async function HomePage() {
  const [settings, categories, brands, featured, fresh, savings, all, marketing, faqs] =
    await Promise.all([
      getPublicSettings(),
      listCategories(),
      listBrands(),
      getShelf("featured", 12),
      getShelf("new", 8),
      getShelf("save", 4),
      listProducts(parseCatalogFilters({})),
      getHomeMarketing(),
      listFaqs(),
    ]);
  const maxDiscount = all.items.reduce<number | null>(
    (m, p) => (p.price.discountPct && p.price.discountPct > (m ?? 0) ? p.price.discountPct : m),
    null,
  );
  const withPhoto = (match: (p: (typeof all.items)[number]) => boolean) =>
    all.items.find((p) => p.cover && match(p))?.cover?.path ?? null;
  const highlights = [
    {
      label: "New In",
      href: "/katalog?sort=new",
      tone: "blush" as const,
      imagePath: withPhoto((p) => p.isNew),
    },
    {
      label: "Sale",
      href: "/katalog?sort=save",
      tone: "butter" as const,
      imagePath: withPhoto((p) => (p.price.discountPct ?? 0) >= 50),
    },
    ...categories.slice(0, 3).map((c, i) => ({
      label: c.name,
      href: `/katalog?category=${c.slug}`,
      tone: (["lav", "bone", "blush"] as const)[i % 3]!,
      imagePath: c.coverPath ?? withPhoto((p) => p.category.id === c.id),
    })),
    ...brands
      .filter((b) => b.isFeatured)
      .slice(0, 3)
      .map((b, i) => ({
        label: b.name,
        href: `/katalog?brand=${b.slug}`,
        tone: (["butter", "lav", "bone"] as const)[i % 3]!,
      })),
  ];

  const banner = (slot: 1 | 2 | 3) => {
    const b = marketing.banners.find((x) => x.slot === slot);
    return b ? <PromoBannerView banner={b} /> : null;
  };

  return (
    <>
      {marketing.hero.length > 0 ? (
        <>
          <h1 className="sr-only">{settings.store.name}: jasa titip dari outlet</h1>
          <HeroCarousel
            slides={marketing.hero.map((h, i) => ({
              id: h.id,
              tab: h.tabLabel,
              node: <HeroSlideView slide={h} product={h.product} priority={i === 0} />,
            }))}
          />
        </>
      ) : (
        <Hero products={featured.filter((p) => p.cover).slice(0, 3)} maxDiscount={maxDiscount} />
      )}
      {marketing.highlights.length > 0 ? (
        <HighlightsRow items={marketing.highlights} />
      ) : (
        <Highlights items={highlights} />
      )}
      <TrustStrip points={settings.trustPoints} />

      <Section>
        <SectionHead
          eyebrow="Baru masuk"
          title="New arrivals"
          italic="arrivals"
          href="/katalog?sort=new"
        />
        <Reveal>
          <ProductGrid products={fresh.slice(0, 4)} />
        </Reveal>
      </Section>
      {banner(1)}

      {savings.length > 0 ? (
        <Section tone="bone">
          <SectionHead
            eyebrow="Dibanding e-commerce"
            title="Best savings vs online"
            italic="savings"
            href="/katalog?sort=save"
          />
          <ProductGrid products={savings} />
          <p className="text-muted mt-6 text-[12px]">
            Perbandingan hanya tampil untuk barang yang punya harga e-commerce tercatat.
          </p>
        </Section>
      ) : null}
      {banner(2)}

      <Section>
        <SectionHead title="Shop by category" italic="category" />
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
          {categories.slice(0, 3).map((c) => (
            <li key={c.id}>
              <CategoryTile
                name={c.name}
                href={`/katalog?category=${c.slug}`}
                imagePath={c.coverPath}
                count={all.items.filter((p) => p.category.id === c.id).length || undefined}
              />
            </li>
          ))}
          <li>
            <ShopAllTile href="/katalog" count={all.total} />
          </li>
        </ul>
      </Section>

      <Section id="cara-kerja" tone="bone">
        <SectionHead title="How it works" italic="works" />
        <div className="grid gap-4 md:grid-cols-3 md:gap-5">
          <StepCard n={1} title="Pilih barangnya">
            Tambahkan ke Titipan, pilih ukuran dan warna.
          </StepCard>
          <StepCard n={2} title="Kirim ke admin">
            Titipanmu terkirim lewat WhatsApp, tanpa akun.
          </StepCard>
          <StepCard n={3} title="Bayar setelah stok pasti">
            Admin cek stok di toko, baru kamu transfer atau QRIS.
          </StepCard>
        </div>
      </Section>

      {banner(3)}
      <Section>
        <SectionHead title="Follow along" italic="along" />
        <FollowAlong social={settings.social} photos={fresh} />
      </Section>

      <RecentlyViewedLazy />
      <Section id="faq">
        <SectionHead title="Good to know" italic="know" />
        <Faq
          channelUrl={settings.whatsapp.channel_url}
          items={faqs.slice(0, 4).map((f) => ({ id: f.id, title: f.question, content: f.answer }))}
        />
        <p className="mt-8">
          <Link href="/faq" className="text-rasp font-semibold underline underline-offset-4">
            Lihat semua FAQ
          </Link>
        </p>
      </Section>

      <Section id="kontak" className="pt-0">
        <p className="text-muted text-[14px]">
          Ada pertanyaan?{" "}
          <Link
            href={`https://wa.me/${settings.whatsapp.number}`}
            className="text-ink font-semibold underline underline-offset-4"
          >
            Chat admin di WhatsApp
          </Link>
          .
        </p>
      </Section>
    </>
  );
}
