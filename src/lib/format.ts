const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

/** Format integer rupiah, mis. 610000 -> "Rp 610.000". Satu-satunya pintu format harga. */
export function formatRupiah(amount: number): string {
  if (!Number.isInteger(amount)) {
    throw new RangeError(`Harga harus bilangan bulat rupiah, dapat: ${amount}`);
  }
  return rupiahFormatter.format(amount).replace(/\u00a0/g, " ");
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

/** Rupiah tanpa spasi ("Rp610.000"), untuk pesan WhatsApp. */
export function formatRupiahCompact(amount: number): string {
  return formatRupiah(amount).replace(/\s/g, "");
}
