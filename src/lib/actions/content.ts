"use server";

import { revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin/session";
import { fixturesEnabled } from "@/lib/fixtures";
import { TAGS } from "@/lib/queries/cache";
import { faqInputSchema, pageInputSchema, settingsInputSchema } from "@/lib/schemas/content";
import { createServerSupabase } from "@/lib/supabase/server";
import { fail, type ActionResult } from "./result";
import { done } from "./done";

const SAMPLE_MODE = "Mode contoh: perubahan tidak disimpan. Hubungkan Supabase untuk menyimpan.";

function dbMessage(error: { code?: string; message: string }): string {
  if (error.code === "23505") return "Slug sudah dipakai halaman lain.";
  if (error.code === "42501") return "Kamu tidak punya izin untuk perubahan ini.";
  if (error.code === "23514") return "Ada isian yang melewati batas. Cek lagi.";
  return "Belum bisa menyimpan. Coba lagi sebentar.";
}

const bust = () => revalidateTag(TAGS.settings, "max");

/** Menyimpan pengaturan toko, WhatsApp, dan sosial. Tiga kunci `public.*` ditulis bersamaan. */
export async function saveSettings(input: unknown): Promise<ActionResult> {
  const session = await requireAdmin(["owner", "editor"]);
  const p = settingsInputSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]!.message, String(p.error.issues[0]!.path[0]));
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const d = p.data;
  const rows = [
    {
      key: "public.store",
      value: { name: d.storeName, address: d.address, maps_url: d.mapsUrl, hours: d.hours },
    },
    {
      key: "public.whatsapp",
      value: { number: d.whatsappNumber, channel_url: d.channelUrl, greeting: d.greeting },
    },
    {
      key: "public.social",
      value: { instagram: d.instagram, tiktok: d.tiktok, is_placeholder: d.isPlaceholder },
    },
  ].map((r) => ({ ...r, updated_by: session.userId }));
  const { error } = await (await createServerSupabase()).from("settings").upsert(rows);
  if (error) return fail(dbMessage(error));
  bust();
  return done();
}

export async function saveFaq(id: string | null, input: unknown): Promise<ActionResult> {
  await requireAdmin(["owner", "editor"]);
  const p = faqInputSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]!.message, String(p.error.issues[0]!.path[0]));
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const row = {
    question: p.data.question,
    answer: p.data.answer,
    group: p.data.group,
    sort_order: p.data.sortOrder,
    is_active: p.data.isActive,
  };
  const db = await createServerSupabase();
  const { error } = id
    ? await db.from("faqs").update(row).eq("id", id)
    : await db.from("faqs").insert(row);
  if (error) return fail(dbMessage(error));
  bust();
  return done();
}

export async function deleteFaq(id: string): Promise<ActionResult> {
  await requireAdmin(["owner", "editor"]);
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const { error } = await (await createServerSupabase()).from("faqs").delete().eq("id", id);
  if (error) return fail(dbMessage(error));
  bust();
  return done();
}

/**
 * Menyimpan halaman statis. Halaman hukum (privasi, syarat) hanya bisa tayang bila yang menyimpan
 * adalah owner dan sudah mencentang "Sudah ditinjau"; editor tetap boleh menulis drafnya.
 */
export async function savePage(id: string | null, input: unknown): Promise<ActionResult> {
  const session = await requireAdmin(["owner", "editor"]);
  const p = pageInputSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]!.message, String(p.error.issues[0]!.path[0]));
  const legal = p.data.slug === "privasi" || p.data.slug === "syarat";
  if (legal && p.data.isPublished && session.role !== "owner")
    return fail("Hanya owner yang bisa menayangkan halaman hukum.", "isPublished");
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const row = {
    slug: p.data.slug,
    title: p.data.title,
    body_md: p.data.bodyMd,
    is_published: p.data.isPublished,
    seo_title: p.data.seoTitle,
    seo_description: p.data.seoDescription,
    updated_by: session.userId,
  };
  const db = await createServerSupabase();
  const { error } = id
    ? await db.from("static_pages").update(row).eq("id", id)
    : await db.from("static_pages").insert(row);
  if (error) return fail(dbMessage(error));
  bust();
  return done();
}

export async function deletePage(id: string): Promise<ActionResult> {
  await requireAdmin(["owner", "editor"]);
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const { error } = await (await createServerSupabase()).from("static_pages").delete().eq("id", id);
  if (error) return fail(dbMessage(error));
  bust();
  return done();
}
