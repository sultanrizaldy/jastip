"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

const MAX_RECENT = 6;

interface PencarianState {
  recent: string[];
  push: (q: string) => void;
  remove: (q: string) => void;
  clear: () => void;
}

/** Pencarian terakhir. Hanya di perangkat pembeli (localStorage), maksimal 6, tidak dikirim ke server. */
export const usePencarian = create<PencarianState>()(
  persist(
    (set, get) => ({
      recent: [],
      push: (q) => {
        const t = q.trim().slice(0, 60);
        if (t.length < 2) return;
        const rest = get().recent.filter((r) => r.toLowerCase() !== t.toLowerCase());
        set({ recent: [t, ...rest].slice(0, MAX_RECENT) });
      },
      remove: (q) => set({ recent: get().recent.filter((r) => r !== q) }),
      clear: () => set({ recent: [] }),
    }),
    { name: "jp.search.recent", storage: createJSONStorage(() => localStorage), version: 1 },
  ),
);
