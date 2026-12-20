import type { Schedulable } from "./schedule";

export type MarketingBg = "blush" | "lav" | "butter" | "ink" | "rasp";

interface Base extends Schedulable {
  id: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface Announcement extends Base {
  style: "ink" | "rasp" | "butter" | "blush";
  text: string;
  linkLabel: string | null;
  linkHref: string | null;
  /** Hitung mundur: tanggal tetap, atau penutupan batch (sudah di-resolve di query). */
  countdownTo: string | null;
  dismissible: boolean;
  placement: "site" | "bio";
}

export interface HeroImage {
  path: string;
  rotate: number;
  ring?: { x: number; y: number; w: number; h: number };
}

export interface HeroSlide extends Base {
  template: "collage" | "spotlight" | "text";
  eyebrow: string | null;
  headline: string;
  accentWord: string | null;
  body: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  tabLabel: string;
  bg: MarketingBg;
  productId: string | null;
  images: HeroImage[];
  handNote: string | null;
  stickerText: string | null;
  stickerBig: string | null;
}

export interface PromoBanner extends Base {
  kind: "countdown" | "free_fee" | "channel" | "custom";
  title: string;
  accentWord: string | null;
  body: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  bg: MarketingBg;
  imagePath: string | null;
  countdownTo: string | null;
  slot: 1 | 2 | 3;
}

export interface HighlightItem extends Base {
  label: string;
  imagePath: string;
  href: string;
  badgeText: string | null;
  version: number;
}

export interface BioLink extends Base {
  title: string;
  subtitle: string | null;
  imagePath: string | null;
  icon: "whatsapp" | "instagram" | "tiktok" | null;
  href: string;
  style: "blush" | "rasp" | "ink" | "white";
}

export interface BatchInfo {
  id: string;
  name: string;
  closesAt: string;
  status: "open" | "closed";
}
