"use client";

import { useHydrated } from "@/lib/use-hydrated";
import { useFavorit } from "@/stores/favorit";

/** Angka kecil di ikon hati header. Tanpa angka bila daftar kosong; ditunda sampai hidrasi agar markup server dan klien sama. */
export function SavedCount() {
  const hydrated = useHydrated();
  const n = useFavorit((s) => s.ids.length);
  if (!hydrated || n === 0) return null;
  return (
    <span className="bg-rasp pointer-events-none absolute -top-0.5 -right-0.5 grid min-w-5 place-items-center rounded-full px-1 text-[11px] leading-5 font-bold text-white">
      <span aria-hidden="true">{n}</span>
      <span className="sr-only">, {n} barang tersimpan</span>
    </span>
  );
}
