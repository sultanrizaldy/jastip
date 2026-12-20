"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { MAX_ITEMS_PER_TITIPAN, MAX_QTY_PER_ITEM } from "@/lib/pricing";

/** Salinan tampilan untuk daftar Titipan. Harga dihitung ulang server sebelum pesan dibuat. */
export interface TitipanLine {
  key: string;
  productId: string;
  slug: string;
  brand: string;
  name: string;
  color: string | null;
  size: string | null;
  qty: number;
  /** Petunjuk harga untuk tampilan cepat saja; bukan sumber kebenaran. */
  hintPrice: number;
  coverPath: string | null;
}

interface TitipanState {
  lines: TitipanLine[];
  /** Mengembalikan "full" bila batas barang tercapai. */
  add: (line: Omit<TitipanLine, "key" | "qty"> & { qty?: number }) => "added" | "merged" | "full";
  setQty: (key: string, qty: number) => void;
  setSize: (key: string, size: string | null) => void;
  remove: (key: string) => void;
  clear: () => void;
}

export const lineKey = (productId: string, size: string | null) => `${productId}::${size ?? ""}`;

export const useTitipan = create<TitipanState>()(
  persist(
    (set, get) => ({
      lines: [],
      add: (input) => {
        const key = lineKey(input.productId, input.size);
        const qty = Math.min(MAX_QTY_PER_ITEM, Math.max(1, input.qty ?? 1));
        const existing = get().lines.find((l) => l.key === key);
        if (existing) {
          set({
            lines: get().lines.map((l) =>
              l.key === key ? { ...l, qty: Math.min(MAX_QTY_PER_ITEM, l.qty + qty) } : l,
            ),
          });
          return "merged";
        }
        if (get().lines.length >= MAX_ITEMS_PER_TITIPAN) return "full";
        set({ lines: [...get().lines, { ...input, key, qty }] });
        return "added";
      },
      setQty: (key, qty) =>
        set({
          lines: get().lines.map((l) =>
            l.key === key ? { ...l, qty: Math.min(MAX_QTY_PER_ITEM, Math.max(1, qty)) } : l,
          ),
        }),
      setSize: (key, size) => {
        const line = get().lines.find((l) => l.key === key);
        if (!line) return;
        const nextKey = lineKey(line.productId, size);
        const clash = get().lines.find((l) => l.key === nextKey && l.key !== key);
        set({
          lines: clash
            ? get()
                .lines.filter((l) => l.key !== key)
                .map((l) =>
                  l.key === nextKey
                    ? { ...l, qty: Math.min(MAX_QTY_PER_ITEM, l.qty + line.qty) }
                    : l,
                )
            : get().lines.map((l) => (l.key === key ? { ...l, size, key: nextKey } : l)),
        });
      },
      remove: (key) => set({ lines: get().lines.filter((l) => l.key !== key) }),
      clear: () => set({ lines: [] }),
    }),
    { name: "jp.titipan.v1", storage: createJSONStorage(() => localStorage), version: 1 },
  ),
);

export const selectCount = (s: TitipanState) => s.lines.reduce((n, l) => n + l.qty, 0);
