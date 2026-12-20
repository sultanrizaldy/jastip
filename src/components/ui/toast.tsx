"use client";

import { create } from "zustand";
import { useEffect, useState } from "react";

interface ToastItem {
  id: number;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastState {
  items: ToastItem[];
  push: (t: Omit<ToastItem, "id">) => void;
  dismiss: (id: number) => void;
}

let nextId = 1;
export const useToastStore = create<ToastState>((set) => ({
  items: [],
  push: (t) => set((s) => ({ items: [...s.items.slice(-2), { ...t, id: nextId++ }] })),
  dismiss: (id) => set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
}));

/** Menampilkan toast dari mana saja di klien. */
export function toast(message: string, action?: { label: string; onClick: () => void }) {
  useToastStore.getState().push({ message, actionLabel: action?.label, onAction: action?.onClick });
}

const DURATION_MS = 4000;

function ToastView({ item }: { item: ToastItem }) {
  const dismiss = useToastStore((s) => s.dismiss);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    // Memudar 200 ms sebelum dihapus, bukan hilang mendadak.
    const out = setTimeout(() => setLeaving(true), DURATION_MS - 200);
    const gone = setTimeout(() => dismiss(item.id), DURATION_MS);
    return () => {
      clearTimeout(out);
      clearTimeout(gone);
    };
  }, [item.id, dismiss]);
  return (
    <div
      className={`rounded-pill bg-ink shadow-float pointer-events-auto flex min-h-12 items-center ${leaving ? "animate-[toast-out_200ms_var(--ease-in-out)_forwards]" : "animate-[toast-in_240ms_var(--ease-out)]"} gap-4 py-2 pr-2 pl-5 text-[14px] text-white`}
    >
      <span>{item.message}</span>
      {item.actionLabel ? (
        <button
          type="button"
          onClick={() => {
            item.onAction?.();
            dismiss(item.id);
          }}
          className="rounded-pill text-ink inline-flex h-9 items-center bg-white px-4 text-[11px] font-bold tracking-[0.14em] uppercase"
        >
          {item.actionLabel}
        </button>
      ) : null}
    </div>
  );
}

/**
 * Pasang sekali di layout. Posisi: bawah di mobile, kanan atas di desktop; tampil sekitar 4 dtk.
 * (Posisi dan lama adalah rekomendasi, belum diputuskan di canvas: lihat DESIGN 4.5.)
 */
export function Toaster() {
  const items = useToastStore((s) => s.items);
  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed inset-x-4 bottom-[calc(max(1rem,env(safe-area-inset-bottom))+var(--sticky-bar,0px))] z-[60] flex flex-col items-center gap-2 md:inset-x-auto md:top-6 md:right-6 md:bottom-auto md:items-end"
    >
      {items.map((i) => (
        <ToastView key={i.id} item={i} />
      ))}
    </div>
  );
}
