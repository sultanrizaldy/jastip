import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark } from "@/components/brand/wordmark";
import { ProductCard } from "@/components/catalog/product-card";
import { ProductImage } from "@/components/catalog/product-image";
import { AnnouncementBar } from "@/components/marketing/announcement-bar";
import { CountdownInline } from "@/components/marketing/countdown";
import { SocialButtons } from "@/components/site/socials";
import { IconInstagram, IconTikTok } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import type { BioLink } from "@/lib/marketing/types";
import { getBioPage } from "@/lib/queries/marketing";
import { getPublicSettings } from "@/lib/queries/settings";

export const metadata: Metadata = {
  title: "Link",
  description: "Semua link Jastip Premium dalam satu tempat.",
  alternates: { canonical: "/bio" },
};

const STYLE: Record<BioLink["style"], { box: string; chip: string }> = {
  blush: { box: "bg-blush text-ink border-transparent", chip: "bg-white/50" },
  // Chip gelap di atas rasp supaya ikon putih tetap lolos kontras 4.5:1.
  rasp: { box: "bg-rasp text-white border-transparent", chip: "bg-black/25" },
  ink: { box: "bg-ink text-white border-transparent", chip: "bg-white/15" },
  white: { box: "bg-white text-ink border-ink", chip: "bg-bone" },
};

const ICON: Record<NonNullable<BioLink["icon"]>, React.ReactNode> = {
  instagram: <IconInstagram size={22} />,
  tiktok: <IconTikTok size={22} />,
  whatsapp: <span className="font-display text-[22px] leading-none font-semibold">WA</span>,
};

function BioButton({ link, priority }: { link: BioLink; priority: boolean }) {
  const external = link.href.startsWith("https://");
  const inner = (
    <>
      <span
        className={cn(
          "relative size-[60px] shrink-0 overflow-hidden rounded-[18px]",
          STYLE[link.style].chip,
        )}
      >
        {link.imagePath ? (
          <ProductImage
            path={link.imagePath}
            bucket="marketing-assets"
            alt=""
            sizes="60px"
            priority={priority}
          />
        ) : link.icon ? (
          <span className="grid size-full place-items-center">{ICON[link.icon]}</span>
        ) : null}
      </span>
      <span className="min-w-0 flex-1">
        <span className="font-display block text-[22px] leading-tight font-semibold">
          {link.title}
        </span>
        {link.subtitle ? <span className="block text-[13px]">{link.subtitle}</span> : null}
      </span>
      <span aria-hidden="true" className="pr-1 text-[22px]">
        →
      </span>
    </>
  );
  const cls = cn(
    "flex min-h-[84px] items-center gap-4 rounded-[26px] border p-3 pr-4 transition-transform duration-[var(--dur-fast)] active:scale-[0.985] motion-reduce:transform-none",
    STYLE[link.style].box,
  );
  return external ? (
    <a
      href={link.href}
      target="_blank"
      rel="noopener noreferrer"
      className={cls}
      data-track="bio_click"
      data-track-link-id={link.id}
    >
      {inner}
    </a>
  ) : (
    <Link href={link.href} className={cls} data-track="bio_click" data-track-link-id={link.id}>
      {inner}
    </Link>
  );
}

/**
 * Tujuan link di bio Instagram dan TikTok (DESIGN 5.5, MARKETING 3.5). Satu kolom, tanpa menu penuh,
 * tanpa pop-up. Semua tombol adalah tautan biasa supaya jalan di in-app browser.
 */
export default async function BioPage() {
  const [bio, settings] = await Promise.all([getBioPage(), getPublicSettings()]);
  const wa = `https://wa.me/${settings.whatsapp.number}`;
  return (
    <>
      <AnnouncementBar items={bio.announcements} />
      <main id="main" className="mx-auto flex w-full max-w-[480px] flex-col gap-8 px-4 py-8">
        <header className="text-center">
          <h1>
            <Link href="/" aria-label="Jastip Premium, ke beranda" className="inline-block">
              <Wordmark size="lg" />
            </Link>
          </h1>
          <p className="text-muted mt-3 text-[14px]">
            Jasa titip dari{" "}
            {settings.store.name === "Jastip Premium" ? "JPO Alam Sutera" : settings.store.name}
          </p>
          <SocialButtons
            social={settings.social}
            className="mt-4 justify-center md:justify-center"
          />
          {bio.batch ? (
            <p className="bg-ink rounded-pill mt-5 inline-flex min-h-11 items-center gap-2 px-5 text-[12px] text-white">
              <span className="font-bold tracking-[0.1em] uppercase">{bio.batch.name}</span>
              <span aria-hidden="true" className="opacity-50">
                ·
              </span>
              <span>ditutup dalam</span>
              <CountdownInline to={bio.batch.closesAt} className="text-blush" />
            </p>
          ) : null}
        </header>

        {bio.links.length > 0 ? (
          <ul className="flex flex-col gap-3">
            {bio.links.map((l, i) => (
              <li key={l.id}>
                <BioButton link={l} priority={i === 0} />
              </li>
            ))}
          </ul>
        ) : (
          <ul className="flex flex-col gap-3">
            <li>
              <BioButton
                link={{
                  id: "default-katalog",
                  title: "Lihat katalog",
                  subtitle: "Semua yang lagi tayang",
                  imagePath: null,
                  icon: null,
                  href: "/katalog",
                  style: "blush",
                  isActive: true,
                  startsAt: null,
                  endsAt: null,
                  sortOrder: 0,
                  createdAt: "",
                  updatedAt: "",
                }}
                priority
              />
            </li>
            <li>
              <BioButton
                link={{
                  id: "default-wa",
                  title: "Chat admin",
                  subtitle: "Tanya stok dan ukuran",
                  imagePath: null,
                  icon: "whatsapp",
                  href: wa,
                  style: "rasp",
                  isActive: true,
                  startsAt: null,
                  endsAt: null,
                  sortOrder: 1,
                  createdAt: "",
                  updatedAt: "",
                }}
                priority={false}
              />
            </li>
          </ul>
        )}

        {bio.picks.length > 0 ? (
          <section aria-labelledby="bio-picks">
            <h2 id="bio-picks" className="font-display mb-4 text-[28px] leading-none font-semibold">
              Pilihan <i className="text-rasp">admin</i>
            </h2>
            <ul className="grid grid-cols-2 gap-3">
              {bio.picks.slice(0, 4).map((p) => (
                <li key={p.id}>
                  <ProductCard product={p} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <footer className="text-muted text-center text-[12px]">
          <Link
            href="/katalog"
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            Buka seluruh katalog
          </Link>
        </footer>
      </main>
    </>
  );
}
