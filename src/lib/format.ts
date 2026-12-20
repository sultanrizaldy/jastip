const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

/** Format integer rupiah, mis. 610000 -> "Rp610.000" (DESIGN 7). Satu-satunya pintu format harga. */
export function formatRupiah(amount: number): string {
  if (!Number.isInteger(amount)) {
    throw new RangeError(`Harga harus bilangan bulat rupiah, dapat: ${amount}`);
  }
  return rupiahFormatter.format(amount).replace(/\s/g, "");
}

/** Persen hemat dibulatkan ke bawah. Kosong jika tidak ada penghematan. */
export function savingsPercent(sell: number, reference: number): number {
  if (reference <= 0 || sell >= reference) return 0;
  return Math.floor(((reference - sell) / reference) * 100);
}

/** Slug URL ringkas dari teks bebas. */
export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Alias lama untuk pesan WhatsApp; formatnya sama dengan `formatRupiah`. */
export const formatRupiahCompact = formatRupiah;
