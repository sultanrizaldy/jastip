"use server";

import { revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin/session";
import { fixturesEnabled } from "@/lib/fixtures";
import { TAGS } from "@/lib/queries/cache";
import { collectionInputSchema, collectionRule } from "@/lib/schemas/collection";
import { createServerSupabase } from "@/lib/supabase/server";
import { fail, type ActionResult } from "./result";
import { done } from "./done";

const SAMPLE_MODE = "Mode contoh: perubahan tidak disimpan. Hubungkan Supabase untuk menyimpan.";

function dbMessage(error: { code?: string; message: string }): string {
  if (error.code === "23505") return "Slug sudah dipakai koleksi lain.";
  if (error.code === "42501") return "Kamu tidak punya izin untuk perubahan ini.";
  if (error.code === "23514") return "Ada isian yang melewati batas. Cek lagi.";
  return "Belum bisa menyimpan. Coba lagi sebentar.";
}

const bust = () => {
  revalidateTag(TAGS.marketing, "max");
  revalidateTag(TAGS.products, "max");
};

export async function saveCollection(id: string | null, input: unknown): Promise<ActionResult> {
  const session = await requireAdmin(["owner", "editor"]);
  const p = collectionInputSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]!.message, String(p.error.issues[0]!.path[0]));
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const v = p.data;
  const row = {
    slug: v.slug,
    title: v.title,
    subtitle: v.subtitle,
    kind: v.kind,
    rule: v.kind === "smart" ? collectionRule(v) : null,
    starts_at: v.startsAt,
    ends_at: v.endsAt,
    is_active: v.isActive,
    sort_order: v.sortOrder,
    seo_title: v.seoTitle,
    seo_description: v.seoDescription,
    updated_by: session.userId,
  };
  const db = await createServerSupabase();
  const saved = id
    ? await db.from("collections").update(row).eq("id", id).select("id").single()
    : await db
        .from("collections")
        .insert({ ...row, created_by: session.userId })
        .select("id")
        .single();
  if (saved.error)
    return fail(dbMessage(saved.error), saved.error.code === "23505" ? "slug" : undefined);

  // Keanggotaan koleksi manual: ganti seluruh daftar, urutan mengikuti urutan pilihan.
  const colId = saved.data.id as string;
  const del = await db.from("collection_products").delete().eq("collection_id", colId);
  if (del.error) return fail(dbMessage(del.error));
  if (v.kind === "manual" && v.productIds.length > 0) {
    const ins = await db
      .from("collection_products")
      .insert(
        v.productIds.map((product_id, i) => ({ collection_id: colId, product_id, sort_order: i })),
      );
    if (ins.error) return fail(dbMessage(ins.error));
  }
  bust();
  return done();
}

export async function toggleCollection(id: string, isActive: boolean): Promise<ActionResult> {
  const session = await requireAdmin(["owner", "editor"]);
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const { error } = await (
    await createServerSupabase()
  )
    .from("collections")
    .update({ is_active: isActive, updated_by: session.userId })
    .eq("id", id);
  if (error) return fail(dbMessage(error));
  bust();
  return done();
}

export async function deleteCollection(id: string): Promise<ActionResult> {
  await requireAdmin(["owner", "editor"]);
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const { error } = await (await createServerSupabase()).from("collections").delete().eq("id", id);
  if (error) return fail(dbMessage(error));
  bust();
  return done();
}
