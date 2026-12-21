import { z } from "zod";
import { createPublicClient } from "../supabase/public";
import { fixturesEnabled } from "../fixtures";
import { fixtureFaqs, fixturePages } from "../fixtures/pages";
import { TAGS, cached } from "./cache";

export const FAQ_GROUPS = [
  { id: "order", label: "Pesanan" },
  { id: "payment", label: "Pembayaran" },
  { id: "shipping", label: "Pengiriman" },
  { id: "general", label: "Umum" },
] as const;
export type FaqGroup = (typeof FAQ_GROUPS)[number]["id"];

export interface Faq {
  id: string;
  group: FaqGroup;
  question: string;
  answer: string;
  sortOrder: number;
}

export interface StaticPage {
  slug: string;
  title: string;
  bodyMd: string;
  seoTitle: string | null;
  seoDescription: string | null;
  updatedAt: string;
}

const faqRow = z.object({
  id: z.uuid(),
  question: z.string(),
  answer: z.string(),
  group: z.enum(["order", "payment", "shipping", "general"]),
  sort_order: z.number().int(),
});
const pageRow = z.object({
  slug: z.string(),
  title: z.string(),
  body_md: z.string(),
  seo_title: z.string().nullable(),
  seo_description: z.string().nullable(),
  updated_at: z.string(),
});

async function listFaqsUncached(): Promise<Faq[]> {
  const { data, error } = await createPublicClient()
    .from("faqs")
    .select("id,question,answer,group,sort_order")
    .order("sort_order");
  if (error) throw error;
  return z
    .array(faqRow)
    .parse(data ?? [])
    .map((r) => ({
      id: r.id,
      group: r.group,
      question: r.question,
      answer: r.answer,
      sortOrder: r.sort_order,
    }));
}
const listFaqsCached = cached(listFaqsUncached, ["faqs"], {
  tags: [TAGS.settings],
  revalidate: 300,
});
/** FAQ yang aktif, urut per kelompok lalu urutan admin. RLS hanya mengembalikan yang aktif. */
export const listFaqs = (): Promise<Faq[]> =>
  fixturesEnabled() ? Promise.resolve(fixtureFaqs) : listFaqsCached();

async function listPagesUncached(): Promise<StaticPage[]> {
  const { data, error } = await createPublicClient()
    .from("static_pages")
    .select("slug,title,body_md,seo_title,seo_description,updated_at");
  if (error) throw error;
  return z
    .array(pageRow)
    .parse(data ?? [])
    .map((r) => ({
      slug: r.slug,
      title: r.title,
      bodyMd: r.body_md,
      seoTitle: r.seo_title,
      seoDescription: r.seo_description,
      updatedAt: r.updated_at,
    }));
}
const listPagesCached = cached(listPagesUncached, ["static-pages"], {
  tags: [TAGS.settings],
  revalidate: 300,
});
/** Halaman statis yang sudah tayang. Halaman draf atau yang menunggu tinjauan hukum tidak pernah muncul di sini. */
export const listStaticPages = (): Promise<StaticPage[]> =>
  fixturesEnabled() ? Promise.resolve(fixturePages) : listPagesCached();

export async function getStaticPage(slug: string): Promise<StaticPage | null> {
  return (await listStaticPages()).find((p) => p.slug === slug) ?? null;
}
