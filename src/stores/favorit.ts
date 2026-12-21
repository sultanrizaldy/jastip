"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface FavoritState {
  ids: string[];
  /** Harga saat disimpan (rupiah), untuk menandai "Harga turun". Opsional: hati lama belum punya. */
  prices: Record<string, number>;
  toggle: (productId: string, price?: number) => boolean;
  has: (productId: string) => boolean;
  remove: (productId: string) => void;
  clear: () => void;
}

const MAX_FAVORITES = 200;

/** Favorit lokal (tanpa akun). Hanya id dan harga saat disimpan; data produk diambil dari server saat halaman Tersimpan dibuka. */
export const useFavorit = create<FavoritState>()(
  persist(
    (set, get) => ({
      ids: [],
      prices: {},
      toggle: (productId, price) => {
        const has = get().ids.includes(productId);
        const prices = { ...(get().prices ?? {}) };
        if (has) delete prices[productId];
        else if (price !== undefined) prices[productId] = price;
        set({
          ids: has
            ? get().ids.filter((i) => i !== productId)
            : [productId, ...get().ids].slice(0, MAX_FAVORITES),
          prices,
        });
        return !has;
      },
      has: (productId) => get().ids.includes(productId),
      remove: (productId) => {
        const prices = { ...(get().prices ?? {}) };
        delete prices[productId];
        set({ ids: get().ids.filter((i) => i !== productId), prices });
      },
      clear: () => set({ ids: [], prices: {} }),
    }),
    { name: "jp.favorit.v1", storage: createJSONStorage(() => localStorage), version: 1 },
  ),
);
