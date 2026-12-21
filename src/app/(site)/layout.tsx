import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { TitipanDrawerLazy } from "@/components/titipan/titipan-drawer-lazy";
import { TopBar } from "@/components/site/top-bar";
import { AnnouncementBar } from "@/components/marketing/announcement-bar";
import { getOpenBatch } from "@/lib/queries/batches";
import { getHomeMarketing } from "@/lib/queries/marketing";
import { listProducts } from "@/lib/queries/products";
import { getPublicSettings } from "@/lib/queries/settings";
import { listBrands } from "@/lib/queries/taxonomy";
import { parseCatalogFilters } from "@/lib/schemas/filters";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, brands, live, marketing, batch] = await Promise.all([
    getPublicSettings(),
    listBrands(),
    listProducts(parseCatalogFilters({})),
    getHomeMarketing(),
    getOpenBatch(),
  ]);
  return (
    <>
      <a
        href="#main"
        className="bg-ink focus:rounded-pill sr-only z-50 px-5 py-3 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Lewati ke konten
      </a>
      <AnnouncementBar items={marketing.announcements} />
      <TopBar liveCount={live.total} settings={settings} />
      <Header />
      <main id="main">{children}</main>
      <Footer settings={settings} brands={brands} />
      <TitipanDrawerLazy waNumber={settings.whatsapp.number} batch={batch} />
    </>
  );
}
