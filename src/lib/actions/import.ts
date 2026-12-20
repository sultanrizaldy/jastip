"use server";

import { revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin/session";
import {
  MAX_IMPORT_ROWS,
  parseCsv,
  planImport,
  recordsFromRows,
  type ImportContext,
  type ImportPlan,
} from "@/lib/admin/csv";
import { slugify } from "@/lib/admin/slug";
import { fixturesEnabled } from "@/lib/fixtures";
import { TAGS } from "@/lib/queries/cache";
import { listBrands, listCategories } from "@/lib/queries/taxonomy";
import { createServerSupabase } from "@/lib/supabase/server";
import { fail, type ActionResult } from "./result";

const MAX_BYTES = 2 * 1024 * 1024;

export interface ImportSummary {
  creates: number;
  updates: number;
  errors: { line: number; message: string }[];
  /** Kolom yang ada di file tetapi belum diproses di versi ini. */
  skippedColumns: string[];
}

async function buildContext(): Promise<ImportContext> {
  const [brands, categories] = await Promise.all([listBrands(), listCategories()]);
  const bySlug = new Map<string, string>();
  const byLegacy = new Map<string, string>();
  if (!fixturesEnabled()) {
    const db = await createServerSupabase();
    const { data } = await db.from("products").select("id, slug, legacy_id").limit(10_000);
    for (const r of data ?? []) {
      bySlug.set(r.slug, r.id);
      if (r.legacy_id) byLegacy.set(r.legacy_id, r.id);
    }
  }
  return { brands, categories, bySlug, byLegacy };
}

async function plan(
  csv: unknown,
): Promise<{ plan: ImportPlan; summary: ImportSummary } | { error: string }> {
  if (typeof csv !== "string" || csv.length === 0) return { error: "File kosong." };
  if (csv.length > MAX_BYTES) return { error: "File terlalu besar (maks 2 MB)." };
  const { records, unknownColumns, missingRequired } = recordsFromRows(parseCsv(csv));
  if (missingRequired.length)
    return {
      error: `Kolom wajib tidak ada: ${missingRequired.join(", ")}. Unduh templat untuk contohnya.`,
    };
  if (records.length > MAX_IMPORT_ROWS)
    return { error: `Maksimal ${MAX_IMPORT_ROWS} baris per impor.` };
  const p = planImport(records, await buildContext());
  const hasTags = records.some((r) => r.tags) ? ["tags"] : [];
  const hasImages = records.some((r) => r.image_urls) ? ["image_urls"] : [];
  return {
    plan: p,
    summary: {
      creates: p.creates,
      updates: p.updates,
      errors: p.errors.slice(0, 200),
      skippedColumns: [...unknownColumns, ...hasTags, ...hasImages],
    },
  };
}

/** Mode uji (dry run): memvalidasi dan menghitung, tanpa menyimpan apa pun. */
export async function dryRunImport(csv: unknown): Promise<ActionResult<ImportSummary>> {
  await requireAdmin(["owner", "editor"]);
  const r = await plan(csv);
  if ("error" in r) return fail(r.error);
  return { ok: true, data: r.summary };
}

/** Menerapkan impor. Rencana dihitung ulang di server dari file yang sama; baris bermasalah dilewati, bukan menggagalkan semuanya. */
export async function applyImport(
  csv: unknown,
): Promise<ActionResult<{ created: number; updated: number; failed: number }>> {
  await requireAdmin(["owner", "editor"]);
  const r = await plan(csv);
  if ("error" in r) return fail(r.error);
  if (fixturesEnabled())
    return fail("Mode contoh: tidak ada yang disimpan. Hubungkan Supabase untuk impor sungguhan.");
  const db = await createServerSupabase();
  let created = 0,
    updated = 0,
    failed = 0;
  const brandName = new Map((await listBrands()).map((b) => [b.id, b.name]));
  for (const row of r.plan.rows) {
    const base = {
      brand_id: row.brandId,
      category_id: row.categoryId,
      name: row.name,
      color: row.color,
      description: row.description,
      store_price: row.storePrice,
      store_sale_price: row.storeSalePrice,
      fee: row.fee,
      selling_price: row.sellingPrice,
      ecommerce_price: row.ecommercePrice,
      ecommerce_url: row.ecommerceUrl,
      legacy_id: row.legacyId,
    };
    // Status Available butuh foto; impor tanpa foto menurunkannya ke draft (aturan database).
    const status = row.status === "available" ? "draft" : row.status;
    let id = row.existingId;
    if (id) {
      const { error } = await db
        .from("products")
        .update({ ...base, ...(row.status === "available" ? {} : { status }) })
        .eq("id", id);
      if (error) {
        failed++;
        continue;
      }
      updated++;
    } else {
      const slug = row.slug || slugify(brandName.get(row.brandId), row.name, row.color);
      const { data, error } = await db
        .from("products")
        .insert({ ...base, slug, status })
        .select("id")
        .single();
      if (error) {
        failed++;
        continue;
      }
      id = data.id;
      created++;
    }
    if (row.sizes.length) {
      await db.from("product_variants").upsert(
        row.sizes.map((s, i) => ({
          product_id: id,
          size_label: s.slice(0, 20),
          state: "in_stock",
          sort_order: i,
        })),
        { onConflict: "product_id,size_label" },
      );
    }
  }
  revalidateTag(TAGS.products, "max");
  return { ok: true, data: { created, updated, failed } };
}
