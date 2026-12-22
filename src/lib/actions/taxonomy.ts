"use server";

import { revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin/session";
import { fixturesEnabled } from "@/lib/fixtures";
import { TAGS } from "@/lib/queries/cache";
import {
  brandInputSchema,
  categoryInputSchema,
  isTaxonomyKind,
  tagInputSchema,
} from "@/lib/schemas/taxonomy";
import { createServerSupabase } from "@/lib/supabase/server";
import { fail, type ActionResult } from "./result";
import { done } from "./done";

const SAMPLE_MODE = "Mode contoh: perubahan tidak disimpan. Hubungkan Supabase untuk menyimpan.";

function dbMessage(error: { code?: string; message: string }): string {
  if (error.code === "23505") return "Nama atau slug sudah dipakai. Ubah sedikit.";
  if (error.code === "23503") return "Item ini masih dipakai produk.";
  if (error.code === "42501") return "Kamu tidak punya izin untuk perubahan ini.";
  if (error.code === "23514") return "Ada isian yang melewati batas. Cek lagi.";
  return "Belum bisa menyimpan. Coba lagi sebentar.";
}

function bust() {
  revalidateTag(TAGS.taxonomy, "max");
  revalidateTag(TAGS.products, "max"); // nama brand dan kategori tampil di kartu produk
}

/** Membuat atau memperbarui satu brand, kategori, atau tag. Validasi ulang di server. */
export async function saveTaxonomy(
  kind: string,
  id: string | null,
  input: unknown,
): Promise<ActionResult> {
  await requireAdmin(["owner", "editor"]);
  if (!isTaxonomyKind(kind)) return fail("Jenis tidak dikenal.");

  let table: "brands" | "categories" | "tags";
  let row: Record<string, unknown>;
  if (kind === "brand") {
    const p = brandInputSchema.safeParse(input);
    if (!p.success) return fail(p.error.issues[0]!.message, String(p.error.issues[0]!.path[0]));
    table = "brands";
    row = {
      name: p.data.name,
      slug: p.data.slug,
      tenant_note: p.data.tenantNote,
      is_featured: p.data.isFeatured,
      description: p.data.description,
    };
  } else if (kind === "kategori") {
    const p = categoryInputSchema.safeParse(input);
    if (!p.success) return fail(p.error.issues[0]!.message, String(p.error.issues[0]!.path[0]));
    if (id && p.data.parentId === id) return fail("Kategori tidak bisa menjadi induk dirinya.");
    table = "categories";
    row = {
      name: p.data.name,
      slug: p.data.slug,
      parent_id: p.data.parentId,
      description: p.data.description,
    };
  } else {
    const p = tagInputSchema.safeParse(input);
    if (!p.success) return fail(p.error.issues[0]!.message, String(p.error.issues[0]!.path[0]));
    table = "tags";
    row = { name: p.data.name, slug: p.data.slug, kind: p.data.kind };
  }

  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const db = await createServerSupabase();
  const { error } = id
    ? await db.from(table).update(row).eq("id", id)
    : await db.from(table).insert(row);
  if (error) return fail(dbMessage(error));
  bust();
  return done();
}

/**
 * Menghapus item. Brand dan kategori yang masih dipakai produk ditolak dengan jumlahnya
 * (ADMIN 6); relasi di database juga `on delete restrict`, jadi ini lapis kedua.
 */
export async function deleteTaxonomy(kind: string, id: string): Promise<ActionResult> {
  await requireAdmin(["owner", "editor"]);
  if (!isTaxonomyKind(kind)) return fail("Jenis tidak dikenal.");
  if (fixturesEnabled()) return fail(SAMPLE_MODE);

  const db = await createServerSupabase();
  if (kind !== "tag") {
    const col = kind === "brand" ? "brand_id" : "category_id";
    const { count } = await db
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq(col, id);
    if (count && count > 0) return fail(`Dipakai oleh ${count} produk. Pindahkan produknya dulu.`);
  }
  const table = kind === "brand" ? "brands" : kind === "kategori" ? "categories" : "tags";
  const { error } = await db.from(table).delete().eq("id", id);
  if (error) return fail(dbMessage(error));
  bust();
  return done();
}
