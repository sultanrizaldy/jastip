/**
 * Mengubah tabel dari file Excel (baris demi baris) menjadi `SheetRow`, bentuk yang sama dengan respons API
 * Google Sheet lama. Murni dan tanpa I/O supaya bisa diuji.
 *
 * Hanya sheet yang kepalanya memuat kolom `brand` dan `product` yang dipakai. Sheet lain di file yang sama
 * (misalnya daftar pengguna lama dengan hash sandi) tidak dibaca sama sekali.
 */
import type { SheetRow } from "./sheet-map";

type Cell = string | number | boolean | Date | null | undefined;

const norm = (v: Cell): string =>
  String(v ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

/** Apakah baris pertama sebuah sheet adalah kepala katalog produk. */
export function isProductSheet(table: readonly (readonly Cell[])[]): boolean {
  const head = (table[0] ?? []).map(norm);
  return head.includes("brand") && head.includes("product");
}

export function rowsFromTable(table: readonly (readonly Cell[])[]): SheetRow[] {
  const [headRow, ...body] = table;
  if (!headRow) return [];
  const keys = headRow.map(norm);
  const out: SheetRow[] = [];
  for (const cells of body) {
    const row: Record<string, unknown> = {};
    let any = false;
    keys.forEach((key, i) => {
      const v = cells[i];
      if (!key || v === null || v === undefined || v === "") return;
      row[key] = v instanceof Date ? v.toISOString() : v;
      any = true;
    });
    if (any) out.push(row as SheetRow);
  }
  return out;
}

/** Pilih sheet produk dari semua sheet di file. Melempar bila tidak ada, atau bila ada lebih dari satu. */
export function pickProductSheet<T extends { sheet: string; data: readonly (readonly Cell[])[] }>(
  sheets: readonly T[],
): T {
  const found = sheets.filter((s) => isProductSheet(s.data));
  if (found.length === 0)
    throw new Error(
      `Tidak ada sheet produk (kepala harus memuat BRAND dan PRODUCT). Sheet di file: ${sheets.map((s) => s.sheet).join(", ")}`,
    );
  if (found.length > 1)
    throw new Error(
      `Ada ${found.length} sheet yang mirip katalog (${found.map((s) => s.sheet).join(", ")}). Sisakan satu di file.`,
    );
  return found[0]!;
}
