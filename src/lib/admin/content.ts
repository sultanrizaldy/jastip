import "server-only";
import { fixtureSettings, fixturesEnabled } from "@/lib/fixtures";
import { fixtureFaqs, fixturePages } from "@/lib/fixtures/pages";
import type { Faq } from "@/lib/queries/pages";
import { createServerSupabase } from "@/lib/supabase/server";

export interface AdminSettings {
  storeName: string;
  address: string;
  mapsUrl: string;
  hours: string;
  whatsappNumber: string;
  channelUrl: string;
  greeting: string;
  instagram: string;
  tiktok: string;
  isPlaceholder: boolean;
}

export interface AdminFaq extends Faq {
  isActive: boolean;
}

export interface AdminPage {
  id: string;
  slug: string;
  title: string;
  bodyMd: string;
  isPublished: boolean;
  seoTitle: string;
  seoDescription: string;
  updatedAt: string;
}

const s = (v: unknown) => (typeof v === "string" ? v : "");

export async function getAdminSettings(): Promise<AdminSettings> {
  let store: Record<string, unknown> = { ...fixtureSettings.store };
  let wa: Record<string, unknown> = { ...fixtureSettings.whatsapp };
  let social: Record<string, unknown> = { ...fixtureSettings.social };
  if (!fixturesEnabled()) {
    const { data, error } = await (
      await createServerSupabase()
    )
      .from("settings")
      .select("key, value")
      .in("key", ["public.store", "public.whatsapp", "public.social"]);
    if (error) throw error;
    const by = new Map(
      (data ?? []).map((r) => [r.key as string, r.value as Record<string, unknown>]),
    );
    store = by.get("public.store") ?? { name: "Jastip Premium" };
    wa = by.get("public.whatsapp") ?? { number: process.env.NEXT_PUBLIC_WA_NUMBER ?? "" };
    social = by.get("public.social") ?? {};
  }
  return {
    storeName: s(store.name),
    address: s(store.address),
    mapsUrl: s(store.maps_url),
    hours: s(store.hours),
    whatsappNumber: s(wa.number),
    channelUrl: s(wa.channel_url),
    greeting: s(wa.greeting),
    instagram: s(social.instagram),
    tiktok: s(social.tiktok),
    isPlaceholder: Boolean(social.is_placeholder),
  };
}

export async function listAdminFaqs(): Promise<AdminFaq[]> {
  if (fixturesEnabled()) return fixtureFaqs.map((f) => ({ ...f, isActive: true }));
  const { data, error } = await (
    await createServerSupabase()
  )
    .from("faqs")
    .select("id, question, answer, group, sort_order, is_active")
    .order("group")
    .order("sort_order");
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id as string,
    question: r.question as string,
    answer: r.answer as string,
    group: r.group as Faq["group"],
    sortOrder: r.sort_order as number,
    isActive: r.is_active as boolean,
  }));
}

const LEGAL_DRAFT = (title: string) =>
  `[Draf kosong. Teks ${title.toLowerCase()} perlu ditulis dan ditinjau bersama penasihat hukum sebelum ditayangkan.]`;

export async function listAdminPages(): Promise<AdminPage[]> {
  if (fixturesEnabled()) {
    const pub: AdminPage[] = fixturePages.map((p) => ({
      id: `fx-${p.slug}`,
      slug: p.slug,
      title: p.title,
      bodyMd: p.bodyMd,
      isPublished: true,
      seoTitle: p.seoTitle ?? "",
      seoDescription: p.seoDescription ?? "",
      updatedAt: p.updatedAt,
    }));
    const legal: AdminPage[] = [
      ["privasi", "Kebijakan privasi"],
      ["syarat", "Syarat dan ketentuan"],
    ].map(([slug, title]) => ({
      id: `fx-${slug}`,
      slug: slug!,
      title: title!,
      bodyMd: LEGAL_DRAFT(title!),
      isPublished: false,
      seoTitle: "",
      seoDescription: "",
      updatedAt: "2026-12-01T00:00:00Z",
    }));
    return [...pub, ...legal];
  }
  const { data, error } = await (
    await createServerSupabase()
  )
    .from("static_pages")
    .select("id, slug, title, body_md, is_published, seo_title, seo_description, updated_at")
    .order("title");
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id as string,
    slug: r.slug as string,
    title: r.title as string,
    bodyMd: r.body_md as string,
    isPublished: r.is_published as boolean,
    seoTitle: s(r.seo_title),
    seoDescription: s(r.seo_description),
    updatedAt: r.updated_at as string,
  }));
}
