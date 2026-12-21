"use client";

import { Button } from "@/components/ui/button";
import { useHydrated } from "@/lib/use-hydrated";
import { useProductsByIds } from "@/lib/use-saved-products";
import { useTerakhirDilihat } from "@/stores/terakhir-dilihat";
import { ProductCard } from "./product-card";

/** Rak "Terakhir kamu lihat": dari perangkat ini saja, kosong berarti tidak tampil sama sekali. */
export default function RecentlyViewed({ excludeId }: { excludeId?: string }) {
  const hydrated = useHydrated();
  const all = useTerakhirDilihat((s) => s.ids);
  const clear = useTerakhirDilihat((s) => s.clear);
  const ids = all.filter((i) => i !== excludeId).slice(0, 8);
  const { items } = useProductsByIds(ids, hydrated);
  if (!hydrated || !items || items.length === 0) return null;

  return (
    <section
      aria-label="Terakhir kamu lihat"
      className="mx-auto max-w-[1440px] px-[var(--gutter)] py-12 md:py-16"
    >
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-[34px] leading-none font-semibold md:text-[48px]">
            Terakhir kamu <i className="text-rasp">lihat</i>
          </h2>
          <p className="text-muted mt-2 text-[13px]">Disimpan di perangkat ini saja</p>
        </div>
        <Button variant="outline" size="sm" onClick={clear}>
          Hapus riwayat
        </Button>
      </div>
      <ul className="grid [scrollbar-width:none] auto-cols-[44%] grid-flow-col gap-3 overflow-x-auto pb-2 md:auto-cols-[calc((100%-60px)/4)] md:gap-5">
        {items.map((p) => (
          <li key={p.id}>
            <ProductCard product={p} />
          </li>
        ))}
      </ul>
    </section>
  );
}
