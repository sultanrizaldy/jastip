import type { Collection } from "../queries/collections";
import { fixtureCatalog } from ".";

/** Koleksi contoh untuk mode fixtures. Teksnya contoh bentuk data, bukan klaim. */
const inHours = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();

export function fixtureCollections(): Collection[] {
  return [
    {
      id: "fx-col-1",
      slug: "sale-akhir-tahun",
      title: "Year-end sale",
      subtitle: "Contoh: barang dengan hemat terbesar dari harga online.",
      kind: "smart",
      rule: { min_save_pct: 25 },
      coverPath: null,
      startsAt: null,
      endsAt: inHours(120),
      sortOrder: 1,
      seoTitle: null,
      seoDescription: null,
    },
    {
      id: "fx-col-2",
      slug: "pilihan-minggu-ini",
      title: "Pilihan minggu ini",
      subtitle: "Contoh: dipilih manual oleh admin.",
      kind: "manual",
      rule: null,
      coverPath: null,
      startsAt: null,
      endsAt: null,
      sortOrder: 2,
      seoTitle: null,
      seoDescription: null,
    },
  ];
}

/** Isi koleksi manual contoh: delapan barang pertama yang tersedia. */
export const fixtureManualIds = (): string[] =>
  fixtureCatalog
    .filter((p) => p.status === "available")
    .slice(0, 8)
    .map((p) => p.id);
