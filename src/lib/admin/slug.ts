/** Slug dari merek, nama, dan warna. Hanya a-z, 0-9, dan tanda hubung (cermin constraint di migrasi 0003). */
export function slugify(...parts: (string | null | undefined)[]): string {
  return parts
    .filter(Boolean)
    .join(" ")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100)
    .replace(/-+$/g, "");
}

/** Peringatan (bukan blokir) untuk form produk, ADMIN 6.3. */
export function priceWarnings(p: {
  storePrice: number;
  fee: number;
  sellingPrice: number;
  ecommercePrice: number | null;
}): string[] {
  const out: string[] = [];
  if (p.sellingPrice > 0 && p.sellingPrice < p.storePrice + p.fee)
    out.push("Harga jual lebih rendah dari harga toko + fee. Cek lagi bila itu tidak disengaja.");
  if (p.ecommercePrice && p.ecommercePrice > 0 && p.sellingPrice > 0) {
    const pct = Math.round((1 - p.sellingPrice / p.ecommercePrice) * 100);
    if (pct > 90) out.push(`Hemat ${pct}% terlihat tidak wajar. Pastikan harga e-commerce benar.`);
  }
  return out;
}
