import { z } from "zod";
import { createPublicClient } from "../supabase/public";
import { fixturesEnabled } from "../fixtures";
import { fixtureMarketing } from "../fixtures/marketing";
import { bySortOrder, isLive, isSafeHref } from "../marketing/schedule";
import type {
  Announcement,
  BatchInfo,
  BioLink,
  HeroSlide,
  HighlightItem,
  PromoBanner,
} from "../marketing/types";
import { getProductsByIds, type ProductCardData } from "./products";
import { TAGS, cached } from "./cache";

/** Batas tayang bersamaan (docs/MARKETING.md bagian 3). */
export const LIMITS = { announcements: 3, hero: 5, highlights: 12, bioLinks: 6 } as const;

const nullableText = z.string().nullable();
const base = {
  id: z.uuid(),
  is_active: z.boolean(),
  starts_at: nullableText,
  ends_at: nullableText,
  sort_order: z.number().int(),
  created_at: z.string(),
  updated_at: z.string(),
};
const batchEmbed = z
  .object({ closes_at: z.string(), status: z.enum(["open", "closed"]) })
  .nullable()
  .default(null);

const announcementRow = z.object({
  ...base,
  style: z.enum(["ink", "rasp", "butter", "blush"]),
  text: z.string(),
  link_label: nullableText,
  link_href: nullableText,
  countdown_to: nullableText,
  dismissible: z.boolean(),
  placement: z.enum(["site", "bio"]),
  batch: batchEmbed,
});
const heroRow = z.object({
  ...base,
  template: z.enum(["collage", "spotlight", "text"]),
  eyebrow: nullableText,
  headline: z.string(),
  accent_word: nullableText,
  body: nullableText,
  cta_label: nullableText,
  cta_href: nullableText,
  tab_label: z.string(),
  bg: z.enum(["blush", "lav", "butter", "ink", "rasp"]),
  product_id: z.uuid().nullable(),
  images: z
    .array(
      z.object({
        path: z.string(),
        rotate: z.number().min(-8).max(8).default(0),
        ring: z
          .object({
            x: z.number().min(0).max(1000),
            y: z.number().min(0).max(1000),
            w: z.number().min(1).max(1000),
            h: z.number().min(1).max(1000),
          })
          .optional(),
      }),
    )
    .max(3),
  hand_note: nullableText,
  sticker_text: nullableText,
  sticker_big: nullableText,
});
const bannerRow = z.object({
  ...base,
  kind: z.enum(["countdown", "free_fee", "channel", "custom"]),
  title: z.string(),
  accent_word: nullableText,
  body: nullableText,
  cta_label: nullableText,
  cta_href: nullableText,
  bg: z.enum(["blush", "lav", "butter", "ink", "rasp"]),
  image_path: nullableText,
  slot: z.number().int().min(1).max(3),
  batch: batchEmbed,
});
const highlightRow = z.object({
  ...base,
  label: z.string(),
  image_path: z.string(),
  href: z.string(),
  badge_text: nullableText,
  version: z.number().int(),
});
const bioRow = z.object({
  ...base,
  title: z.string(),
  subtitle: nullableText,
  image_path: nullableText,
  icon: z.enum(["whatsapp", "instagram", "tiktok"]).nullable(),
  href: z.string(),
  style: z.enum(["blush", "rasp", "ink", "white"]),
});

const common = (r: { id: string; is_active: boolean; starts_at: string | null; ends_at: string | null; sort_order: number; created_at: string; updated_at: string }) => ({
  id: r.id,
  isActive: r.is_active,
  startsAt: r.starts_at,
  endsAt: r.ends_at,
  sortOrder: r.sort_order,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

/** Hitung mundur ke batch yang sudah tutup tidak boleh tampil (MARKETING 3.1). */
function resolveCountdown(
  fixed: string | null,
  batch: { closes_at: string; status: string } | null,
  now: Date,
): { to: string | null; expired: boolean } {
  const to = batch ? (batch.status === "open" ? batch.closes_at : null) : fixed;
  if (batch && !to) return { to: null, expired: true };
  if (to && new Date(to).getTime() <= now.getTime()) return { to, expired: true };
  return { to, expired: false };
}

async function readRows<T extends z.ZodType>(
  table: string,
  select: string,
  schema: T,
): Promise<z.infer<T>[]> {
  const { data, error } = await createPublicClient().from(table).select(select);
  if (error) throw error;
  return z.array(schema).parse(data ?? []);
}

export interface HomeMarketing {
  announcements: Announcement[];
  hero: Array<HeroSlide & { product: ProductCardData | null }>;
  banners: PromoBanner[];
  highlights: HighlightItem[];
}

async function getHomeMarketingUncached(): Promise<HomeMarketing> {
  const now = new Date();
  const [ann, hero, banners, hl] = await Promise.all([
    readRows("announcements", "*, batch:batches(closes_at, status)", announcementRow),
    readRows("hero_slides", "*", heroRow),
    readRows("promo_banners", "*, batch:batches(closes_at, status)", bannerRow),
    readRows("highlights", "*", highlightRow),
  ]);

  const announcements = ann
    .filter((r) => r.placement === "site")
    .map((r) => {
      const c = resolveCountdown(r.countdown_to, r.batch, now);
      return { r, c };
    })
    .filter(({ r, c }) => !c.expired && (!r.link_href || isSafeHref(r.link_href)))
    .map(
      ({ r, c }): Announcement => ({
        ...common(r),
        style: r.style,
        text: r.text,
        linkLabel: r.link_label,
        linkHref: r.link_href,
        countdownTo: c.to,
        dismissible: r.dismissible,
        placement: r.placement,
      }),
    )
    .filter((a) => isLive(a, now))
    .sort(bySortOrder)
    .slice(0, LIMITS.announcements);

  const spotlightIds = hero.filter((h) => h.template === "spotlight" && h.product_id).map((h) => h.product_id!);
  const spotlight = new Map((await getProductsByIds(spotlightIds)).map((p) => [p.id, p]));
  const slides = hero
    .map((r): HeroSlide & { product: ProductCardData | null } => ({
      ...common(r),
      template: r.template,
      eyebrow: r.eyebrow,
      headline: r.headline,
      accentWord: r.accent_word,
      body: r.body,
      ctaLabel: r.cta_label,
      ctaHref: r.cta_href && isSafeHref(r.cta_href) ? r.cta_href : null,
      tabLabel: r.tab_label,
      bg: r.bg,
      productId: r.product_id,
      images: r.images,
      handNote: r.hand_note,
      stickerText: r.sticker_text,
      stickerBig: r.sticker_big,
      product: r.product_id ? (spotlight.get(r.product_id) ?? null) : null,
    }))
    // Template B tanpa produk yang masih tayang atau tersedia tidak ditampilkan.
    .filter((h) => h.template !== "spotlight" || (h.product && h.product.status === "available"))
    .filter((h) => isLive(h, now))
    .sort(bySortOrder)
    .slice(0, LIMITS.hero);

  const bySlot = new Map<number, PromoBanner>();
  for (const b of banners
    .map((r) => ({ r, c: resolveCountdown(null, r.batch, now) }))
    .filter(({ r, c }) => !(r.kind === "countdown" && c.expired))
    .map(
      ({ r, c }): PromoBanner => ({
        ...common(r),
        kind: r.kind,
        title: r.title,
        accentWord: r.accent_word,
        body: r.body,
        ctaLabel: r.cta_label,
        ctaHref: r.cta_href && isSafeHref(r.cta_href) ? r.cta_href : null,
        bg: r.bg,
        imagePath: r.image_path,
        countdownTo: c.to,
        slot: r.slot as 1 | 2 | 3,
      }),
    )
    .filter((b) => isLive(b, now))
    .sort(bySortOrder)) {
    if (!bySlot.has(b.slot)) bySlot.set(b.slot, b);
  }

  const highlights = hl
    .filter((r) => isSafeHref(r.href))
    .map(
      (r): HighlightItem => ({
        ...common(r),
        label: r.label,
        imagePath: r.image_path,
        href: r.href,
        badgeText: r.badge_text,
        version: r.version,
      }),
    )
    .filter((h) => isLive(h, now))
    .sort(bySortOrder)
    .slice(0, LIMITS.highlights);

  return { announcements, hero: slides, banners: [...bySlot.values()], highlights };
}

const getHomeMarketingCached = cached(getHomeMarketingUncached, ["home-marketing"], {
  tags: [TAGS.marketing, TAGS.products],
  revalidate: 60,
});

export function getHomeMarketing(): Promise<HomeMarketing> {
  return fixturesEnabled() ? Promise.resolve(fixtureMarketing()) : getHomeMarketingCached();
}

export interface BioPage {
  announcements: Announcement[];
  links: BioLink[];
  picks: ProductCardData[];
  batch: BatchInfo | null;
}

async function getBioPageUncached(): Promise<BioPage> {
  const now = new Date();
  const client = createPublicClient();
  const [ann, links, batchRes] = await Promise.all([
    readRows("announcements", "*, batch:batches(closes_at, status)", announcementRow),
    readRows("bio_links", "*", bioRow),
    client.from("batches").select("id, name, closes_at, status").eq("status", "open").limit(1),
  ]);
  if (batchRes.error) throw batchRes.error;
  const batchRow = z
    .array(z.object({ id: z.uuid(), name: z.string(), closes_at: z.string(), status: z.enum(["open", "closed"]) }))
    .parse(batchRes.data ?? [])[0];
  const batch: BatchInfo | null =
    batchRow && new Date(batchRow.closes_at).getTime() > now.getTime()
      ? { id: batchRow.id, name: batchRow.name, closesAt: batchRow.closes_at, status: batchRow.status }
      : null;

  const announcements = ann
    .filter((r) => r.placement === "bio")
    .map((r) => ({ r, c: resolveCountdown(r.countdown_to, r.batch, now) }))
    .filter(({ r, c }) => !c.expired && (!r.link_href || isSafeHref(r.link_href)))
    .map(
      ({ r, c }): Announcement => ({
        ...common(r),
        style: r.style,
        text: r.text,
        linkLabel: r.link_label,
        linkHref: r.link_href,
        countdownTo: c.to,
        dismissible: r.dismissible,
        placement: r.placement,
      }),
    )
    .filter((a) => isLive(a, now))
    .sort(bySortOrder)
    .slice(0, 1);

  const bio = links
    .filter((r) => isSafeHref(r.href))
    .map(
      (r): BioLink => ({
        ...common(r),
        title: r.title,
        subtitle: r.subtitle,
        imagePath: r.image_path,
        icon: r.icon,
        href: r.href,
        style: r.style,
      }),
    )
    .filter((l) => isLive(l, now))
    .sort(bySortOrder)
    .slice(0, LIMITS.bioLinks);

  // "Pilihan admin": produk unggulan yang tersedia, dipilih manual lewat is_featured.
  const { data: picks, error } = await client
    .from("v_products_public")
    .select("id")
    .eq("is_featured", true)
    .eq("status", "available")
    .limit(4);
  if (error) throw error;
  const pickIds = z.array(z.object({ id: z.uuid() })).parse(picks ?? []).map((p) => p.id);
  return { announcements, links: bio, picks: await getProductsByIds(pickIds), batch };
}

const getBioPageCached = cached(getBioPageUncached, ["bio-page"], {
  tags: [TAGS.marketing, TAGS.products, TAGS.settings],
  revalidate: 60,
});

export function getBioPage(): Promise<BioPage> {
  return fixturesEnabled() ? Promise.resolve(fixtureMarketing().bio) : getBioPageCached();
}
