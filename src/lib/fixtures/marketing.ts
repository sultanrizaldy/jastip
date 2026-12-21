import type { BioPage, HomeMarketing } from "../queries/marketing";
import type { BioLink, HeroSlide } from "../marketing/types";
import type { ProductCardData } from "../queries/products";
import { fixtureCatalog } from ".";

/**
 * Konten marketing contoh untuk mode fixtures. Semua teks adalah contoh bentuk data,
 * bukan klaim. Jadwal dihitung dari "sekarang" supaya selalu tayang.
 */
const iso = (offsetHours: number) => new Date(Date.now() + offsetHours * 3_600_000).toISOString();
const common = (n: number) => ({
  isActive: true,
  startsAt: null,
  endsAt: null,
  sortOrder: n,
  createdAt: "2026-12-01T00:00:00Z",
  updatedAt: "2026-12-01T00:00:00Z",
});

export function fixtureMarketing(): HomeMarketing & { bio: BioPage } {
  const spot =
    fixtureCatalog.find((p) => p.cover && p.status === "available" && p.price.discountPct) ?? null;
  const home: HomeMarketing = {
    announcements: [
      {
        ...common(1),
        id: "fx-ann-1",
        style: "ink",
        text: "Contoh: batch berikutnya tutup sebentar lagi",
        linkLabel: "Titip sekarang",
        linkHref: "/katalog",
        countdownTo: iso(52),
        dismissible: true,
        placement: "site",
      },
      {
        ...common(2),
        id: "fx-ann-2",
        style: "blush",
        text: "Contoh: tanya admin dulu soal ukuran dan stok",
        linkLabel: null,
        linkHref: null,
        countdownTo: null,
        dismissible: true,
        placement: "site",
      },
    ],
    hero: (
      [
        {
          ...common(1),
          id: "fx-hero-1",
          template: "collage",
          eyebrow: "JPO Alam Sutera · Jasa titip",
          headline: "Titip dari Outlet, sampai rumah",
          accentWord: "Outlet",
          body: "Pilih barangnya, kirim Titipan, kami cek stok di toko. Bayar setelah stok pasti.",
          ctaLabel: "Shop sale",
          ctaHref: "/katalog?sort=save",
          tabLabel: "Sale",
          bg: "blush",
          productId: null,
          images: [
            { path: "/dev/ph-1.svg", rotate: -5, ring: { x: 180, y: 380, w: 640, h: 300 } },
            { path: "/dev/ph-2.svg", rotate: 4 },
            { path: "/dev/ph-3.svg", rotate: -2 },
          ],
          handNote: "Contoh catatan tangan",
          stickerText: "DISKON TOKO",
          stickerBig: "70",
          product: null,
        },
        {
          ...common(2),
          id: "fx-hero-2",
          template: "spotlight",
          eyebrow: "Pilihan minggu ini",
          headline: "Satu pasang, harga outlet",
          accentWord: "outlet",
          body: null,
          ctaLabel: "Lihat produk",
          ctaHref: spot ? `/produk/${spot.slug}` : "/katalog",
          tabLabel: "Pick",
          bg: "lav",
          productId: spot?.id ?? null,
          images: [],
          handNote: null,
          stickerText: null,
          stickerBig: null,
          product: spot,
        },
        {
          ...common(3),
          id: "fx-hero-3",
          template: "text",
          eyebrow: "Info batch",
          headline: "Batch berikutnya dibuka Sabtu",
          accentWord: "Sabtu",
          body: "Contoh isi pengumuman. Admin bisa mengganti teks ini kapan saja dari panel.",
          ctaLabel: "Lihat katalog",
          ctaHref: "/katalog",
          tabLabel: "Info",
          bg: "butter",
          productId: null,
          images: [],
          handNote: null,
          stickerText: null,
          stickerBig: null,
          product: null,
        },
      ] satisfies Array<HeroSlide & { product: ProductCardData | null }>
    ).filter((s) => s.template !== "spotlight" || s.product),
    banners: [
      {
        ...common(1),
        id: "fx-banner-1",
        kind: "countdown",
        title: "Batch ditutup sebentar lagi",
        accentWord: "ditutup",
        body: "Contoh: titip sebelum hitung mundur habis supaya ikut batch ini.",
        ctaLabel: "Mulai titip",
        ctaHref: "/katalog",
        bg: "rasp",
        imagePath: null,
        countdownTo: iso(52),
        slot: 1,
      },
      {
        ...common(1),
        id: "fx-banner-2",
        kind: "free_fee",
        title: "Contoh: gratis fee untuk belanja besar",
        accentWord: "gratis fee",
        body: "Syarat dan nominal diatur admin lewat promosi.",
        ctaLabel: null,
        ctaHref: null,
        bg: "lav",
        imagePath: null,
        countdownTo: null,
        slot: 2,
      },
    ],
    highlights: [
      ["New In", "/katalog?sort=new", "/dev/ph-1.svg", null],
      ["Sale", "/katalog?sort=save", "/dev/ph-2.svg", "-70%"],
      ["Sneakers", "/katalog?category=sneakers", "/dev/ph-3.svg", null],
      ["Bags", "/katalog?category=bags", "/dev/ph-4.svg", null],
      ["Last call", "/katalog?sort=new", "/dev/ph-2.svg", null],
    ].map(([label, href, imagePath, badge], i) => ({
      ...common(i + 1),
      id: `fx-hl-${i}`,
      label: label as string,
      imagePath: imagePath as string,
      href: href as string,
      badgeText: badge as string | null,
      version: 1,
    })),
  };

  const bio: BioPage = {
    announcements: [],
    batch: { id: "fx-batch", name: "Batch contoh", closesAt: iso(52), status: "open" },
    links: (
      [
        {
          title: "Lihat katalog",
          subtitle: "Semua yang lagi tayang",
          imagePath: "/dev/ph-1.svg",
          icon: null,
          href: "/katalog",
          style: "blush",
        },
        {
          title: "Chat admin",
          subtitle: "Tanya stok dan ukuran",
          imagePath: null,
          icon: "whatsapp",
          href: "https://wa.me/6285121804117",
          style: "rasp",
        },
        {
          title: "Sale sampai 70%",
          subtitle: "Diskon toko JPO",
          imagePath: "/dev/ph-2.svg",
          icon: null,
          href: "/katalog?sort=save",
          style: "ink",
        },
        {
          title: "New in",
          subtitle: "Baru masuk minggu ini",
          imagePath: null,
          icon: null,
          href: "/katalog?sort=new",
          style: "white",
        },
      ] satisfies Array<
        Pick<BioLink, "title" | "subtitle" | "imagePath" | "icon" | "href" | "style">
      >
    ).map((l, i) => ({
      ...common(i + 1),
      id: `fx-bio-${i}`,
      ...l,
    })),
    picks: fixtureCatalog.filter((p) => p.cover && p.status === "available").slice(0, 4),
  };
  return { ...home, bio };
}
