/**
 * Impor sekali dari Google Sheet ke Supabase (docs/MIGRATION.md).
 *
 *   pnpm import:sheet --dry-run              validasi dan laporan, tanpa menulis
 *   pnpm import:sheet                        impor sungguhan
 *   pnpm import:sheet --only=L353,M124       subset berdasarkan legacy_id
 *   pnpm import:sheet --skip-images          tanpa foto (staging cepat)
 *   pnpm import:sheet --force                timpa produk yang sudah disunting admin
 *   pnpm import:sheet --file=Produk.xlsx     baca dari file Excel (hanya sheet produk), bukan dari API
 *
 * Env (impor sungguhan): NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
 * Env opsional: SHEET_API_URL (default: endpoint situs lama; diabaikan bila memakai --file).
 * Foto mengikuti STORAGE_DRIVER (supabase bawaan, atau s3 dengan S3_*; lihat .env.example).
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { slugify } from "../src/lib/format";
import { createStorage } from "../src/lib/storage/factory";
import { pickProductSheet, rowsFromTable } from "./lib/xlsx-rows";
import {
  CATEGORY_MAP,
  mapSheetRows,
  summarize,
  type MappedProduct,
  type SheetRow,
} from "./lib/sheet-map";

const DEFAULT_SHEET_API =
  "https://script.google.com/macros/s/AKfycbzUM4wtt93EW7nuz9NyEW5ZsPNXVhUFxnULvgco2YlHlTXf12W_FwmKvmihEkXEseeu/exec";

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(`--${name}`);
const value = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];

const DRY_RUN = flag("dry-run");
const SKIP_IMAGES = flag("skip-images");
const FORCE = flag("force");
const FILE = value("file");
const ONLY = value("only")
  ?.split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const CONCURRENCY = 5;

interface ImageFailure {
  legacyId: string;
  url: string;
  reason: string;
}

async function readFileRows(path: string): Promise<SheetRow[]> {
  const { default: readXlsxFile } = await import("read-excel-file/node");
  const sheets = (await readXlsxFile(path)) as { sheet: string; data: unknown[][] }[];
  const picked = pickProductSheet(sheets as never);
  console.log(`File: sheet "${picked.sheet}" dipakai; sheet lain tidak dibaca`);
  return rowsFromTable(picked.data as never);
}

async function fetchSheet(): Promise<SheetRow[]> {
  if (FILE) return readFileRows(FILE);
  const res = await fetch(process.env.SHEET_API_URL ?? DEFAULT_SHEET_API, { redirect: "follow" });
  if (!res.ok) throw new Error(`Sheet API ${res.status}`);
  const json = (await res.json()) as { data?: SheetRow[] };
  if (!Array.isArray(json.data)) throw new Error("Respons Sheet tidak berisi `data`");
  return json.data;
}

async function withRetry<T>(fn: () => Promise<T>, tries = 3): Promise<T> {
  let last: unknown;
  for (let i = 0; i < tries; i += 1) {
    try {
      return await fn();
    } catch (e) {
      last = e;
      await new Promise((r) => setTimeout(r, 500 * 2 ** i));
    }
  }
  throw last;
}

async function pool<T>(items: T[], size: number, fn: (item: T) => Promise<void>): Promise<void> {
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (next < items.length) {
        const item = items[next++] as T;
        await fn(item);
      }
    }),
  );
}

/** MIGRATION 6: unduh, validasi, WebP maks 2000 px, placeholder buram. */
async function prepareImage(url: string) {
  const res = await withRetry(async () => {
    const r = await fetch(url, { signal: AbortSignal.timeout(20_000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r;
  });
  const type = res.headers.get("content-type") ?? "";
  if (!type.startsWith("image/")) throw new Error(`Bukan gambar (${type || "tanpa tipe"})`);
  const input = Buffer.from(await res.arrayBuffer());
  if (input.length < 5 * 1024) throw new Error("Gambar terlalu kecil (< 5 KB)");
  const meta = await sharp(input).metadata();
  if (!meta.width || meta.width < 640) throw new Error(`Lebar ${meta.width ?? "?"} px (< 640)`);

  const { data, info } = await sharp(input)
    .rotate()
    .resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true });
  const blur = await sharp(input).rotate().resize(12).webp({ quality: 40 }).toBuffer();
  return {
    data,
    width: info.width,
    height: info.height,
    blurDataUrl: `data:image/webp;base64,${blur.toString("base64")}`,
  };
}

function adminClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key)
    throw new Error(
      "Atur NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY (atau pakai --dry-run)",
    );
  return createClient(url, key, { auth: { persistSession: false } });
}

async function main() {
  const rows = await fetchSheet();
  console.log(`Sheet: ${rows.length} baris`);

  let db: SupabaseClient | null = null;
  const existingSlugs = new Map<string, string>();
  const takenSlugs = new Set<string>();
  const existingProducts = new Map<string, { id: string; updated_by: string | null }>();

  if (!DRY_RUN) {
    db = adminClient();
    const { data, error } = await db.from("products").select("id, slug, legacy_id, updated_by");
    if (error) throw error;
    for (const p of data ?? []) {
      takenSlugs.add(p.slug);
      if (p.legacy_id) {
        existingSlugs.set(p.legacy_id, p.slug);
        existingProducts.set(p.legacy_id, { id: p.id, updated_by: p.updated_by });
      }
    }
  }

  const mapped = mapSheetRows(rows, { takenSlugs, existingSlugs });
  const selected = ONLY
    ? mapped.products.filter((p) => ONLY.includes(p.legacyId))
    : mapped.products;
  const summary = summarize(rows.length, { ...mapped, products: selected });

  const report: Record<string, unknown> = {
    summary,
    skipped: mapped.skipped,
    needsReview: selected
      .filter((p) => p.needsReview)
      .map((p) => ({
        legacyId: p.legacyId,
        name: `${p.brandName} ${p.name}`,
        warnings: p.warnings,
      })),
    merged: mapped.merged,
    slugChanges: mapped.slugChanges,
    imageFailures: [] as ImageFailure[],
  };

  if (DRY_RUN || !db) {
    console.log("\n=== DRY RUN (tidak ada yang ditulis) ===");
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  const client = db;
  const storage = createStorage(() => client);
  const stats = { created: 0, updated: 0, skippedEdited: 0, imagesOk: 0, imagesFailed: 0 };
  const imageFailures = report.imageFailures as ImageFailure[];

  // Taxonomy: categories come from seed.sql; brands are created on demand.
  const { data: cats, error: catErr } = await client.from("categories").select("id, slug");
  if (catErr) throw catErr;
  const categoryId = new Map((cats ?? []).map((c) => [c.slug as string, c.id as string]));
  for (const c of Object.values(CATEGORY_MAP)) {
    if (!categoryId.has(c.slug))
      throw new Error(`Kategori "${c.slug}" belum ada. Jalankan seed.sql dulu.`);
  }

  const brandId = new Map<string, string>();
  const { data: existingBrands, error: brandErr } = await client
    .from("brands")
    .select("id, name, slug");
  if (brandErr) throw brandErr;
  const brandSlugs = new Set<string>();
  for (const b of existingBrands ?? []) {
    brandId.set((b.name as string).toLowerCase(), b.id as string);
    brandSlugs.add(b.slug as string);
  }
  for (const name of [...new Set(selected.map((p) => p.brandName))]) {
    if (brandId.has(name.toLowerCase())) continue;
    let slug = slugify(name) || "brand";
    for (let i = 2; brandSlugs.has(slug); i += 1) slug = `${slugify(name)}-${i}`;
    const { data, error } = await client
      .from("brands")
      .insert({ name, slug })
      .select("id")
      .single();
    if (error) throw error;
    brandId.set(name.toLowerCase(), data.id as string);
    brandSlugs.add(slug);
  }

  const startedAt = new Date().toISOString();

  async function importOne(p: MappedProduct) {
    const existing = existingProducts.get(p.legacyId);
    if (existing?.updated_by && !FORCE) {
      stats.skippedEdited += 1;
      return;
    }
    const fields = {
      brand_id: brandId.get(p.brandName.toLowerCase()),
      category_id: categoryId.get(p.categorySlug),
      name: p.name,
      color: p.color,
      store_price: p.storePrice,
      store_sale_price: p.storeSalePrice,
      fee: p.fee,
      selling_price: p.sellingPrice,
      ecommerce_price: p.ecommercePrice,
      ecommerce_url: p.ecommerceUrl,
    };

    let productId: string;
    if (existing) {
      const { error } = await client.from("products").update(fields).eq("id", existing.id);
      if (error) throw error;
      productId = existing.id;
      stats.updated += 1;
    } else {
      // Always created as draft: `available` needs a photo first (trigger).
      const { data, error } = await client
        .from("products")
        .insert({ ...fields, slug: p.slug, legacy_id: p.legacyId, status: "draft" })
        .select("id")
        .single();
      if (error) throw error;
      productId = data.id as string;
      stats.created += 1;
    }

    let hasImage = false;
    if (!SKIP_IMAGES) {
      const { count } = await client
        .from("product_images")
        .select("id", { count: "exact", head: true })
        .eq("product_id", productId);
      hasImage = (count ?? 0) > 0;
      if (!hasImage) {
        if (!p.imageUrl) {
          imageFailures.push({ legacyId: p.legacyId, url: "", reason: "Tidak ada URL foto" });
          stats.imagesFailed += 1;
        } else {
          try {
            const img = await prepareImage(p.imageUrl);
            const path = `${productId}/${randomUUID()}.webp`;
            await storage.put("product-images", path, img.data, "image/webp");
            const { error } = await client.from("product_images").insert({
              product_id: productId,
              storage_path: path,
              width: img.width,
              height: img.height,
              blur_data_url: img.blurDataUrl,
              sort_order: 0,
            });
            if (error) throw error;
            hasImage = true;
            stats.imagesOk += 1;
          } catch (e) {
            imageFailures.push({
              legacyId: p.legacyId,
              url: p.imageUrl,
              reason: e instanceof Error ? e.message : String(e),
            });
            stats.imagesFailed += 1;
          }
        }
      }
    }

    // Publish only when allowed: available needs a photo; hidden/draft do not.
    if (
      p.targetStatus === "hidden" ||
      (p.targetStatus === "available" && (hasImage || (SKIP_IMAGES === false && hasImage)))
    ) {
      const { error } = await client
        .from("products")
        .update({ status: p.targetStatus, published_at: new Date().toISOString() })
        .eq("id", productId)
        .is("published_at", null);
      if (error) throw error;
    }
  }

  await pool(selected, CONCURRENCY, async (p) => {
    try {
      await importOne(p);
    } catch (e) {
      (report.skipped as unknown[]).push({
        index: -1,
        legacyId: p.legacyId,
        reason: e instanceof Error ? e.message : String(e),
      });
    }
  });

  const failRate = selected.length ? stats.imagesFailed / selected.length : 0;
  report.stats = stats;
  const { error: runErr } = await client.from("import_runs").insert({
    source: "google_sheet",
    dry_run: false,
    started_at: startedAt,
    finished_at: new Date().toISOString(),
    stats: { ...summary, ...stats },
    report,
  });
  if (runErr) console.error("Gagal menyimpan import_runs:", runErr.message);

  console.log(JSON.stringify({ summary, stats }, null, 2));
  console.log(`Foto gagal: ${(failRate * 100).toFixed(1)}% (target < 2%)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
