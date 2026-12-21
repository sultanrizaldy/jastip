"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

const MAX_VIEWED = 10;

interface TerakhirState {
  ids: string[];
  push: (productId: string) => void;
  clear: () => void;
}

/** Produk yang terakhir dibuka. Hanya di perangkat pembeli (localStorage), maksimal 10, tidak dikirim ke server. */
export const useTerakhirDilihat = create<TerakhirState>()(
  persist(
    (set, get) => ({
      ids: [],
      push: (productId) => {
        const rest = get().ids.filter((i) => i !== productId);
        set({ ids: [productId, ...rest].slice(0, MAX_VIEWED) });
      },
      clear: () => set({ ids: [] }),
    }),
    { name: "jp.viewed.v1", storage: createJSONStorage(() => localStorage), version: 1 },
  ),
);
