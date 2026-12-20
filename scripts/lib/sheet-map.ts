/**
 * Pemetaan baris Google Sheet lama ke produk baru (docs/MIGRATION.md bagian 3-5).
 * Murni dan tanpa I/O supaya bisa diuji; skrip impor yang menulis ke database.
 */
import { slugify } from "../../src/lib/format";

export interface SheetRow {
  id?: unknown;
  brand?: unknown;
  category?: unknown;
  product?: unknown;
  variant?: unknown;
  "ori store price"?: unknown;
  "discounted store price"?: unknown;
  fee?: unknown;
  "selling price"?: unknown;
  "e-commerce price"?: unknown;
  link?: unknown;
  images?: unknown;
  status?: unknown;
}

export type TargetStatus = "available" | "hidden" | "draft";

export const CATEGORY_MAP: Record<string, { slug: string; name: string }> = {
  shoes: { slug: "sneakers", name: "Sneakers" },
  slipper: { slug: "slippers", name: "Slippers" },
  bag: { slug: "bags", name: "Bags" },
  shirt: { slug: "baju", name: "Baju" },
  wallet: { slug: "dompet", name: "Dompet" },
};

export interface MappedProduct {
  legacyId: string;
  brandName: string;
  categorySlug: string;
  name: string;
  color: string | null;
  storePrice: number;
  storeSalePrice: number | null;
  fee: number;
  sellingPrice: number;
  ecommercePrice: number | null;
  ecommerceUrl: string | null;
  imageUrl: string | null;
  /** Status akhir bila foto berhasil. Produk selalu dibuat sebagai draft lebih dulu. */
  targetStatus: TargetStatus;
  slug: string;
  warnings: string[];
  /** Masuk daftar "perlu ditinjau" di laporan. */
  needsReview: boolean;
}

export interface SkippedRow {
  index: number;
  legacyId: string | null;
  reason: string;
}

export interface MapResult {
  products: MappedProduct[];
  skipped: SkippedRow[];
  merged: { legacyId: string; reason: string }[];
  slugChanges: { legacyId: string; wanted: string; got: string }[];
}

const clean = (v: unknown): string =>
  String(v ?? "")
    .replace(/\s+/g, " ")
    .trim();

function toInt(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(String(v).replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) ? Math.round(n) : null;
}

function isHttpUrl(v: string): boolean {
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

/** "Adidas Campus 00s" dengan merek "Adidas" menjadi "Campus 00s". */
export function stripBrandPrefix(product: string, brand: string): string {
  const p = clean(product);
  const b = clean(brand);
  if (b && p.toLowerCase().startsWith(`${b.toLowerCase()} `)) return p.slice(b.length + 1).trim();
  return p;
}

export function mapStatus(raw: unknown): { status: TargetStatus; review: boolean } {
  const s = clean(raw).toLowerCase();
  if (s === "tampil") return { status: "available", review: false };
  if (s === "sembunyi") return { status: "hidden", review: false };
  return { status: "draft", review: true };
}

/** Image URL: minta lebar 1600 untuk kualitas impor. */
export function upgradeImageUrl(url: string): string {
  return url.replace(/=w\d+(-h\d+)?(-[a-z]+)*$/i, "=w1600");
}

export function allocateSlug(base: string, taken: Set<string>): string {
  const root = base || "produk";
  if (!taken.has(root)) return root;
  for (let i = 2; ; i += 1) {
    const candidate = `${root}-${i}`;
    if (!taken.has(candidate)) return candidate;
  }
}

interface Options {
  /** Slug yang sudah dipakai di database (agar impor ulang tidak bentrok). */
  takenSlugs?: Set<string>;
  /** legacy_id → slug yang sudah ada, supaya impor ulang mempertahankan slug. */
  existingSlugs?: Map<string, string>;
}

const fingerprint = (
  p: Pick<MappedProduct, "brandName" | "name" | "color" | "storePrice" | "sellingPrice">,
) => [p.brandName, p.name, p.color ?? "", p.storePrice, p.sellingPrice].join("|").toLowerCase();

export function mapSheetRows(rows: readonly SheetRow[], options: Options = {}): MapResult {
  const taken = new Set(options.takenSlugs ?? []);
  const result: MapResult = { products: [], skipped: [], merged: [], slugChanges: [] };
  const seenIds = new Map<string, MappedProduct>();
  const dupCount = new Map<string, number>();

  rows.forEach((row, index) => {
    const legacyIdRaw = clean(row.id) || null;
    const skip = (reason: string) => result.skipped.push({ index, legacyId: legacyIdRaw, reason });

    const brandName = clean(row.brand);
    const name = stripBrandPrefix(clean(row.product), brandName);
    if (!brandName || !name) return skip("Merek atau nama kosong");
    if (!legacyIdRaw) return skip("ID kosong");

    const sellingPrice = toInt(row["selling price"]);
    if (sellingPrice === null || sellingPrice <= 0)
      return skip("Harga jual kosong, 0, atau bukan angka");

    const category = CATEGORY_MAP[clean(row.category).toLowerCase()];
    if (!category) return skip(`Kategori tidak dikenal: "${clean(row.category)}"`);

    const warnings: string[] = [];
    let needsReview = false;
    const { status, review } = mapStatus(row.status);
    let targetStatus = status;
    if (review) {
      needsReview = true;
      warnings.push("Status kosong atau tidak dikenal: diimpor sebagai draft untuk ditinjau");
    }

    const storePrice = toInt(row["ori store price"]) ?? 0;
    let storeSalePrice = toInt(row["discounted store price"]);
    if (!storeSalePrice) storeSalePrice = null;
    const fee = Math.max(0, toInt(row.fee) ?? 0);

    if (storeSalePrice !== null && storeSalePrice > storePrice) {
      warnings.push(
        `Harga diskon toko (${storeSalePrice}) melebihi harga toko (${storePrice}): diskon dikosongkan, diimpor sebagai draft`,
      );
      storeSalePrice = null;
      targetStatus = "draft";
      needsReview = true;
    }
    if (storeSalePrice !== null && sellingPrice < storeSalePrice + fee) {
      warnings.push("Harga janggal: harga jual lebih rendah dari harga diskon toko + fee");
      needsReview = true;
    }

    let ecommercePrice = toInt(row["e-commerce price"]);
    if (!ecommercePrice) ecommercePrice = null;

    const link = clean(row.link);
    const ecommerceUrl = link && isHttpUrl(link) ? link : null;
    const imageUrl = clean(row.images);

    const candidate: MappedProduct = {
      legacyId: legacyIdRaw,
      brandName,
      categorySlug: category.slug,
      name,
      color: clean(row.variant) || null,
      storePrice,
      storeSalePrice,
      fee,
      sellingPrice,
      ecommercePrice,
      ecommerceUrl,
      imageUrl: imageUrl && isHttpUrl(imageUrl) ? upgradeImageUrl(imageUrl) : null,
      targetStatus,
      slug: "",
      warnings,
      needsReview,
    };

    // Duplicate legacy ids (MIGRATION 5).
    const prior = seenIds.get(legacyIdRaw);
    if (prior) {
      if (fingerprint(prior) === fingerprint(candidate)) {
        result.merged.push({ legacyId: legacyIdRaw, reason: "Baris ganda identik digabung" });
        return;
      }
      const n = (dupCount.get(legacyIdRaw) ?? 1) + 1;
      dupCount.set(legacyIdRaw, n);
      candidate.legacyId = `${legacyIdRaw}-${n}`;
      candidate.needsReview = true;
      candidate.warnings.push(
        `ID ganda "${legacyIdRaw}" dengan data berbeda: diberi akhiran -${n}`,
      );
      prior.needsReview = true;
      if (!prior.warnings.some((w) => w.startsWith("ID ganda")))
        prior.warnings.push(`ID ganda "${legacyIdRaw}" dengan data berbeda`);
    } else {
      seenIds.set(legacyIdRaw, candidate);
    }

    // Slug: keep the existing one on re-runs, otherwise brand + name + color.
    const existing = options.existingSlugs?.get(candidate.legacyId);
    if (existing) {
      candidate.slug = existing;
    } else {
      const wanted = slugify([brandName, name, candidate.color].filter(Boolean).join(" "));
      candidate.slug = allocateSlug(wanted, taken);
      if (candidate.slug !== wanted)
        result.slugChanges.push({ legacyId: candidate.legacyId, wanted, got: candidate.slug });
    }
    taken.add(candidate.slug);

    result.products.push(candidate);
  });

  return result;
}

export interface Summary {
  total: number;
  toImport: number;
  skipped: number;
  merged: number;
  byStatus: Record<TargetStatus, number>;
  needsReview: number;
  warnings: number;
  withEcommerce: number;
  withoutImage: number;
}

export function summarize(rowsTotal: number, r: MapResult): Summary {
  const byStatus: Record<TargetStatus, number> = { available: 0, hidden: 0, draft: 0 };
  for (const p of r.products) byStatus[p.targetStatus] += 1;
  return {
    total: rowsTotal,
    toImport: r.products.length,
    skipped: r.skipped.length,
    merged: r.merged.length,
    byStatus,
    needsReview: r.products.filter((p) => p.needsReview).length,
    warnings: r.products.reduce((n, p) => n + p.warnings.length, 0),
    withEcommerce: r.products.filter((p) => p.ecommercePrice !== null).length,
    withoutImage: r.products.filter((p) => !p.imageUrl).length,
  };
}
