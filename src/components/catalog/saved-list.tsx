"use client";

import Link from "next/link";
import { ButtonLink, Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { EmptyState } from "@/components/states/empty-state";
import { formatRupiah } from "@/lib/format";
import type { ProductCardData } from "@/lib/queries/products";
import { useHydrated } from "@/lib/use-hydrated";
import { useProductsByIds } from "@/lib/use-saved-products";
import { buildWaUrl } from "@/lib/whatsapp";
import { useFavorit } from "@/stores/favorit";
import { useTitipan } from "@/stores/titipan";
import { ProductCard } from "./product-card";
import { ProductGridSkeleton } from "./product-grid";

/** Halaman Tersimpan: daftar di perangkat ini, dengan keadaan Tersedia, Harga turun, Habis, dan Tidak dijual lagi. */
export function SavedList({ waNumber }: { waNumber: string }) {
  const hydrated = useHydrated();
  const ids = useFavorit((s) => s.ids);
  const prices = useFavorit((s) => s.prices ?? {});
  const remove = useFavorit((s) => s.remove);
  const addToTitipan = useTitipan((s) => s.add);
  const { items, failed, loading } = useProductsByIds(ids, hydrated);

  if (!hydrated || loading)
    return <ProductGridSkeleton count={Math.min(8, Math.max(ids.length, 4))} />;

  if (ids.length === 0) {
    return (
      <EmptyState
        title="Belum ada yang"
        accent="disimpan"
        action={<ButtonLink href="/katalog">Lihat katalog</ButtonLink>}
      >
        Tap hati di barang yang kamu suka. Daftarnya tersimpan di perangkat ini saja.
      </EmptyState>
    );
  }

  if (failed || !items) {
    return (
      <EmptyState title="Daftar belum bisa" accent="dimuat">
        Coba muat ulang halaman sebentar lagi.
      </EmptyState>
    );
  }

  const byId = new Map(items.map((p) => [p.id, p]));
  const available = items.filter((p) => p.status === "available");

  const addAll = () => {
    let added = 0;
    let full = false;
    for (const p of available) {
      const r = addToTitipan({
        productId: p.id,
        slug: p.slug,
        brand: p.brand.name,
        name: p.name,
        color: p.color,
        size: null,
        hintPrice: p.price.effective,
        coverPath: p.cover?.path ?? null,
      });
      if (r === "full") {
        full = true;
        break;
      }
      added++;
    }
    toast(
      full
        ? `${added} barang masuk. Titipan penuh (maks 30).`
        : `${added} barang ditambahkan ke Titipan`,
    );
  };

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted text-[14px]" aria-live="polite">
          {ids.length} barang disimpan · {available.length} tersedia
        </p>
        {available.length > 0 ? (
          <Button onClick={addAll}>Tambah {available.length} tersedia ke Titipan</Button>
        ) : null}
      </div>

      <ul className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-5 xl:grid-cols-4">
        {ids.map((id) => {
          const p = byId.get(id);
          if (!p) return <GoneItem key={id} onRemove={() => remove(id)} />;
          return (
            <li key={id}>
              <ProductCard product={p} />
              <SavedNote product={p} savedPrice={prices[id]} waNumber={waNumber} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function SavedNote({
  product,
  savedPrice,
  waNumber,
}: {
  product: ProductCardData;
  savedPrice: number | undefined;
  waNumber: string;
}) {
  if (product.status === "sold_out") {
    const msg = `Halo admin, tolong kabari aku kalau ${product.brand.name} ${product.name} ready lagi`;
    return (
      <p className="mt-2 px-1 text-[13px]">
        <Link
          href={buildWaUrl(waNumber, msg)}
          className="text-rasp font-semibold underline underline-offset-4"
        >
          Kabari aku lewat WhatsApp
        </Link>
      </p>
    );
  }
  if (savedPrice !== undefined && product.price.effective < savedPrice) {
    return (
      <p className="text-rasp mt-2 px-1 text-[13px] font-semibold">
        Harga turun {formatRupiah(savedPrice - product.price.effective)} dari saat kamu simpan
      </p>
    );
  }
  return null;
}

function GoneItem({ onRemove }: { onRemove: () => void }) {
  return (
    <li className="bg-bone flex min-h-[220px] flex-col items-start justify-between rounded-[22px] p-5">
      <div>
        <p className="font-display text-[26px] leading-none font-semibold">Tidak dijual lagi</p>
        <p className="text-muted mt-2 text-[13px] leading-relaxed">
          Barang ini sudah tidak ada di katalog.
        </p>
      </div>
      <Button variant="outline" size="sm" onClick={onRemove}>
        Hapus dari daftar
      </Button>
    </li>
  );
}
