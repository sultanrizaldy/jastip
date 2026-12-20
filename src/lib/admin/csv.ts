/** CSV katalog (ADMIN 6.5): parser RFC 4180, pembuat, dan validasi dry run. Murni, tanpa akses database. */

export const CSV_COLUMNS = [
  "legacy_id",
  "slug",
  "brand",
  "category",
  "name",
  "color",
  "store_price",
  "store_sale_price",
  "fee",
  "selling_price",
  "ecommerce_price",
  "ecommerce_url",
  "status",
  "published_at",
  "tags",
  "sizes",
  "image_urls",
  "description",
] as const;
export type CsvColumn = (typeof CSV_COLUMNS)[number];
export type CsvRecord = Partial<Record<CsvColumn, string>>;

export const MAX_IMPORT_ROWS = 2000;

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!;
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      cell = "";
      if (row.some((x) => x !== "")) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x !== "")) rows.push(row);
  return rows;
}

/** Sel yang diawali = + - @ diberi tanda kutip tunggal agar tidak dieksekusi sebagai rumus di Excel/Sheets. */
function escapeCell(v: string): string {
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCsv(records: CsvRecord[]): string {
  const lines = [CSV_COLUMNS.join(",")];
  for (const r of records) lines.push(CSV_COLUMNS.map((c) => escapeCell(r[c] ?? "")).join(","));
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

export function recordsFromRows(rows: string[][]): {
  records: CsvRecord[];
  unknownColumns: string[];
  missingRequired: string[];
} {
  const header = (rows[0] ?? []).map((h) => h.trim().toLowerCase());
  const known = new Set<string>(CSV_COLUMNS);
  const unknownColumns = header.filter((h) => h && !known.has(h));
  const required = ["brand", "category", "name", "store_price", "selling_price"];
  const missingRequired = required.filter((r) => !header.includes(r));
  const records = rows.slice(1).map((cells) => {
    const rec: CsvRecord = {};
    header.forEach((h, i) => {
      if (known.has(h)) rec[h as CsvColumn] = (cells[i] ?? "").trim();
    });
    return rec;
  });
  return { records, unknownColumns, missingRequired };
}

export interface ImportContext {
  brands: { id: string; name: string }[];
  categories: { id: string; name: string }[];
  /** slug -> id dan legacy_id -> id produk yang sudah ada. */
  bySlug: Map<string, string>;
  byLegacy: Map<string, string>;
}

export interface ImportPlanRow {
  line: number;
  action: "create" | "update";
  existingId: string | null;
  slug: string;
  brandId: string;
  categoryId: string;
  name: string;
  color: string | null;
  storePrice: number;
  storeSalePrice: number | null;
  fee: number;
  sellingPrice: number;
  ecommercePrice: number | null;
  ecommerceUrl: string | null;
  status: "draft" | "available" | "sold_out" | "hidden" | "archived";
  tags: string[];
  sizes: string[];
  imageUrls: string[];
  description: string | null;
  legacyId: string | null;
}
export interface ImportPlan {
  rows: ImportPlanRow[];
  errors: { line: number; message: string }[];
  creates: number;
  updates: number;
}

const STATUSES = ["draft", "available", "sold_out", "hidden", "archived"] as const;
const intOrNull = (v: string | undefined): number | null | "bad" => {
  if (v === undefined || v === "") return null;
  if (!/^\d{1,10}$/.test(v)) return "bad";
  return Number(v);
};
const list = (v: string | undefined, sep: string) =>
  v
    ? v
        .split(sep)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

/** Dry run: memvalidasi tiap baris dan menyusun rencana. Tidak menyimpan apa pun. Nomor baris mengikuti file (header = 1). */
export function planImport(records: CsvRecord[], ctx: ImportContext): ImportPlan {
  const plan: ImportPlan = { rows: [], errors: [], creates: 0, updates: 0 };
  const seen = new Set<string>();
  if (records.length > MAX_IMPORT_ROWS) {
    plan.errors.push({
      line: 0,
      message: `Maksimal ${MAX_IMPORT_ROWS} baris per impor. Pecah file menjadi beberapa bagian.`,
    });
    return plan;
  }
  const norm = (s: string) => s.trim().toLowerCase();
  records.forEach((r, idx) => {
    const line = idx + 2;
    const err = (message: string) => plan.errors.push({ line, message });
    const brand = ctx.brands.find((b) => norm(b.name) === norm(r.brand ?? ""));
    const category = ctx.categories.find((c) => norm(c.name) === norm(r.category ?? ""));
    if (!r.name) return err("Nama produk kosong.");
    if (!brand) return err(`Merek “${r.brand ?? ""}” belum ada. Tambah dulu di daftar brand.`);
    if (!category) return err(`Kategori “${r.category ?? ""}” belum ada.`);
    const store = intOrNull(r.store_price);
    const sale = intOrNull(r.store_sale_price);
    const fee = intOrNull(r.fee);
    const selling = intOrNull(r.selling_price);
    const ec = intOrNull(r.ecommerce_price);
    if (store === "bad" || store === null) return err("store_price harus angka rupiah bulat.");
    if (selling === "bad" || selling === null)
      return err("selling_price harus angka rupiah bulat.");
    if (sale === "bad" || fee === "bad" || ec === "bad")
      return err("Harga harus angka rupiah bulat tanpa titik atau koma.");
    if (sale !== null && sale > store)
      return err("store_sale_price tidak boleh melebihi store_price.");
    const status = (r.status || "draft") as (typeof STATUSES)[number];
    if (!STATUSES.includes(status)) return err(`status “${r.status}” tidak dikenal.`);
    if (r.ecommerce_url && !/^https?:\/\//i.test(r.ecommerce_url))
      return err("ecommerce_url harus diawali http:// atau https://.");
    const slug = r.slug && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(r.slug) ? r.slug : undefined;
    if (r.slug && !slug) return err("slug hanya huruf kecil, angka, dan tanda hubung.");

    const existingId =
      (r.legacy_id && ctx.byLegacy.get(r.legacy_id)) || (slug && ctx.bySlug.get(slug)) || null;
    const key = existingId ?? `new:${slug ?? `${brand.id}:${norm(r.name)}:${norm(r.color ?? "")}`}`;
    if (seen.has(key)) return err("Baris ganda untuk produk yang sama di file ini.");
    seen.add(key);

    const action = existingId ? "update" : "create";
    plan[action === "create" ? "creates" : "updates"]++;
    plan.rows.push({
      line,
      action,
      existingId,
      slug: slug ?? "",
      brandId: brand.id,
      categoryId: category.id,
      name: r.name,
      color: r.color || null,
      storePrice: store,
      storeSalePrice: sale,
      fee: fee ?? 0,
      sellingPrice: selling,
      ecommercePrice: ec,
      ecommerceUrl: r.ecommerce_url || null,
      status,
      tags: list(r.tags, "|"),
      sizes: list(r.sizes, "|"),
      imageUrls: list(r.image_urls, "|"),
      description: r.description || null,
      legacyId: r.legacy_id || null,
    });
  });
  return plan;
}
