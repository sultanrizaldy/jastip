"use client";

import { useEffect, useState } from "react";
import type { ProductCardData } from "@/lib/queries/products";

type State = { key: string; items: ProductCardData[] } | { key: string; error: true };

/** Mengambil kartu produk terkini untuk daftar id lokal. `loading` bila belum ada jawaban untuk daftar id yang sekarang. */
export function useProductsByIds(ids: string[], enabled: boolean) {
  const key = ids.join(",");
  const [state, setState] = useState<State | null>(null);

  useEffect(() => {
    if (!enabled || !key) return;
    const ctl = new AbortController();
    fetch(`/api/products?ids=${key}`, { signal: ctl.signal })
      .then((r) => (r.ok ? (r.json() as Promise<{ items: ProductCardData[] }>) : Promise.reject()))
      .then((d) => setState({ key, items: d.items }))
      .catch((e: unknown) => {
        if (!(e instanceof DOMException && e.name === "AbortError")) setState({ key, error: true });
      });
    return () => ctl.abort();
  }, [key, enabled]);

  const current = state && state.key === key ? state : null;
  return {
    items: current && "items" in current ? current.items : null,
    failed: current !== null && "error" in current,
    loading: enabled && key !== "" && current === null,
  };
}
