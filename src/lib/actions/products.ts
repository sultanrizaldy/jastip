"use server";

import { revalidateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/session";
import { fixturesEnabled } from "@/lib/fixtures";
import { TAGS } from "@/lib/queries/cache";
import {
  productInputSchema,
  ringSchema,
  variantInputSchema,
  type ProductInput,
} from "@/lib/schemas/product";
import { getStorage } from "@/lib/storage";
import { createServerSupabase } from "@/lib/supabase/server";
import { fail, type ActionResult } from "./result";
import { done, doneWith } from "./done";

const SAMPLE_MODE = "Mode contoh: perubahan tidak disimpan. Hubungkan Supabase untuk menyimpan.";

/** Menerjemahkan galat database ke pesan yang bisa ditindaklanjuti. */
function dbMessage(error: { code?: string; message: string }): { error: string; field?: string } {
  if (error.code === "23505")
    return { error: "Slug sudah dipakai produk lain. Ubah sedikit.", field: "slug" };
  if (error.message.includes("photo"))
    return { error: "Produk butuh minimal satu foto sebelum tayang.", field: "status" };
  if (error.code === "42501") return { error: "Kamu tidak punya izin untuk perubahan ini." };
  return { error: "Belum bisa menyimpan. Coba lagi sebentar." };
}

function toRow(p: ProductInput) {
  return {
    slug: p.slug,
    brand_id: p.brandId,
    category_id: p.categoryId,
    name: p.name,
    color: p.color,
    description: p.description,
    store_price: p.storePrice,
    store_sale_price: p.storeSalePrice,
    fee: p.fee,
    selling_price: p.sellingPrice,
    ecommerce_price: p.ecommercePrice,
    ecommerce_url: p.ecommerceUrl,
    promo_price: p.promoPrice,
    promo_starts_at: p.promoStartsAt,
    promo_ends_at: p.promoEndsAt,
    status: p.status,
    published_at:
      p.status === "available" && !p.publishedAt ? new Date().toISOString() : p.publishedAt,
    badges: p.badges,
    is_featured: p.isFeatured,
    source_url: p.sourceUrl,
    admin_note: p.adminNote,
  };
}

function bust(id?: string) {
  revalidateTag(TAGS.products, "max");
  if (id) revalidateTag(TAGS.product(id), "max");
}

const variantsSchema = z.array(variantInputSchema).max(40);

/**
 * Membuat atau memperbarui produk. Validasi ulang di server (aturan 7: klien tidak dipercaya);
 * `expectedUpdatedAt` menjadi penguncian optimis agar dua admin tidak saling menimpa.
 */
export async function saveProduct(
  id: string | null,
  input: unknown,
  variants: unknown,
): Promise<ActionResult<{ id: string; updatedAt: string }>> {
  await requireAdmin(["owner", "editor"]);
  const parsed = productInputSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0]!;
    return fail(issue.message, String(issue.path[0] ?? ""));
  }
  const vs = variantsSchema.safeParse(variants ?? []);
  if (!vs.success) return fail("Ukuran tidak valid.", "variants");
  if (fixturesEnabled()) return fail(SAMPLE_MODE);

  const db = await createServerSupabase();
  const row = toRow(parsed.data);
  let productId = id;
  let updatedAt: string;

  if (id) {
    let q = db.from("products").update(row).eq("id", id);
    if (parsed.data.expectedUpdatedAt) q = q.eq("updated_at", parsed.data.expectedUpdatedAt);
    const { data, error } = await q.select("id, updated_at");
    if (error) {
      const m = dbMessage(error);
      return fail(m.error, m.field);
    }
    if (!data?.length)
      return fail(
        "Produk ini sudah diubah orang lain. Muat ulang untuk melihat versi terbaru.",
        "conflict",
      );
    updatedAt = data[0]!.updated_at;
  } else {
    const { data, error } = await db.from("products").insert(row).select("id, updated_at").single();
    if (error) {
      const m = dbMessage(error);
      return fail(m.error, m.field);
    }
    productId = data.id;
    updatedAt = data.updated_at;
  }

  // Ukuran: simpan yang ada, buang yang dihapus. Kunci unik (product_id, size_label).
  const wanted = vs.data;
  if (productId) {
    const { error: upErr } = wanted.length
      ? await db.from("product_variants").upsert(
          wanted.map((v, i) => ({
            product_id: productId,
            size_label: v.sizeLabel,
            state: v.state,
            sort_order: i,
          })),
          { onConflict: "product_id,size_label" },
        )
      : { error: null };
    if (upErr) return fail("Produk tersimpan, tetapi ukuran belum. Coba simpan lagi.");
    const labels = wanted.map((v) => v.sizeLabel);
    const del = db.from("product_variants").delete().eq("product_id", productId);
    const { error: delErr } = labels.length
      ? await del.not(
          "size_label",
          "in",
          `(${labels.map((l) => `"${l.replace(/"/g, "")}"`).join(",")})`,
        )
      : await del;
    if (delErr)
      return fail("Produk tersimpan, tetapi ukuran lama belum terhapus. Coba simpan lagi.");
  }

  bust(productId ?? undefined);
  return doneWith({ id: productId!, updatedAt });
}

const registerSchema = z.object({
  productId: z.uuid(),
  path: z
    .string()
    .min(3)
    .max(300)
    .regex(/^[a-zA-Z0-9/_.-]+$/),
  width: z.number().int().positive().max(10000),
  height: z.number().int().positive().max(10000),
});

/** Mencatat foto yang sudah diunggah klien ke Storage. Foto pertama otomatis jadi cover (urutan terkecil). */
export async function registerImage(input: unknown): Promise<ActionResult<{ id: string }>> {
  await requireAdmin(["owner", "editor"]);
  const p = registerSchema.safeParse(input);
  if (!p.success) return fail("Data foto tidak valid.");
  if (!p.data.path.startsWith(`${p.data.productId}/`))
    return fail("Path foto tidak sesuai produk.");
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const db = await createServerSupabase();
  const { data: last } = await db
    .from("product_images")
    .select("sort_order")
    .eq("product_id", p.data.productId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { data, error } = await db
    .from("product_images")
    .insert({
      product_id: p.data.productId,
      storage_path: p.data.path,
      width: p.data.width,
      height: p.data.height,
      sort_order: (last?.sort_order ?? -1) + 1,
    })
    .select("id")
    .single();
  if (error) return fail("Foto terunggah, tetapi belum tercatat. Coba lagi.");
  bust(p.data.productId);
  return doneWith({ id: data.id });
}

const metaSchema = z.object({
  imageId: z.uuid(),
  alt: z.string().trim().max(200).nullable(),
  handNote: z.string().trim().max(40).nullable(),
  ring: ringSchema.nullable(),
});

export async function updateImageMeta(input: unknown): Promise<ActionResult> {
  await requireAdmin(["owner", "editor"]);
  const p = metaSchema.safeParse(input);
  if (!p.success) return fail("Catatan atau penanda tidak valid.");
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const db = await createServerSupabase();
  const { ring } = p.data;
  const { error } = await db
    .from("product_images")
    .update({
      alt: p.data.alt || null,
      hand_note: p.data.handNote || null,
      ring_x: ring?.x ?? null,
      ring_y: ring?.y ?? null,
      ring_w: ring?.w ?? null,
      ring_h: ring?.h ?? null,
    })
    .eq("id", p.data.imageId);
  if (error) return fail("Belum bisa menyimpan catatan foto.");
  bust();
  return done();
}

export async function reorderImages(
  productId: string,
  orderedIds: string[],
): Promise<ActionResult> {
  await requireAdmin(["owner", "editor"]);
  const ok =
    z.uuid().safeParse(productId).success &&
    z.array(z.uuid()).max(30).safeParse(orderedIds).success;
  if (!ok) return fail("Urutan tidak valid.");
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const db = await createServerSupabase();
  for (const [i, imageId] of orderedIds.entries()) {
    const { error } = await db
      .from("product_images")
      .update({ sort_order: i })
      .eq("id", imageId)
      .eq("product_id", productId);
    if (error) return fail("Belum bisa mengubah urutan foto.");
  }
  bust(productId);
  return done();
}

export async function deleteImage(imageId: string): Promise<ActionResult> {
  await requireAdmin(["owner", "editor"]);
  if (!z.uuid().safeParse(imageId).success) return fail("Foto tidak valid.");
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const db = await createServerSupabase();
  const { data, error } = await db
    .from("product_images")
    .delete()
    .eq("id", imageId)
    .select("storage_path, product_id")
    .single();
  if (error)
    return fail(
      "Foto belum bisa dihapus. Mungkin ini satu-satunya foto produk yang sedang tayang.",
    );
  // Best effort: the row is already gone, an orphan file is cleaned up later rather than failing the delete.
  await getStorage()
    .remove("product-images", [data.storage_path])
    .catch(() => undefined);
  bust(data.product_id);
  return done();
}
