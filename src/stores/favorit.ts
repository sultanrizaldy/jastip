"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface FavoritState {
  ids: string[];
  toggle: (productId: string) => boolean;
  has: (productId: string) => boolean;
  clear: () => void;
}

const MAX_FAVORITES = 200;

/** Favorit lokal (tanpa akun). Hanya id produk; data produk diambil dari server saat halaman Saved dibuka. */
export const useFavorit = create<FavoritState>()(
  persist(
    (set, get) => ({
      ids: [],
      toggle: (productId) => {
        const has = get().ids.includes(productId);
        set({
          ids: has
            ? get().ids.filter((i) => i !== productId)
            : [productId, ...get().ids].slice(0, MAX_FAVORITES),
        });
        return !has;
      },
      has: (productId) => get().ids.includes(productId),
      clear: () => set({ ids: [] }),
    }),
    { name: "jp.favorit.v1", storage: createJSONStorage(() => localStorage), version: 1 },
  ),
);
