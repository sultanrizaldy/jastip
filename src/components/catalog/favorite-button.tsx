"use client";

import { useState } from "react";
import { IconButton } from "@/components/ui/button";
import { IconHeart } from "@/components/ui/icons";
import { toast } from "@/components/ui/toast";
import { useHydrated } from "@/lib/use-hydrated";
import { useFavorit } from "@/stores/favorit";
import { cn } from "@/lib/cn";

/** Tombol hati. aria-pressed + label "Save {nama}". Animasi pop 320 ms (tanpa membal bila reduced motion). */
export function FavoriteButton({
  productId,
  name,
  price,
  className,
}: {
  productId: string;
  name: string;
  /** Harga saat ini, disimpan untuk tanda "Harga turun" di halaman Tersimpan. */
  price?: number;
  className?: string;
}) {
  const hydrated = useHydrated();
  const saved = useFavorit((s) => s.ids.includes(productId));
  const toggle = useFavorit((s) => s.toggle);
  const [popKey, setPopKey] = useState(0);
  const pressed = hydrated && saved;

  return (
    <IconButton
      label={pressed ? `Hapus ${name} dari Saved` : `Save ${name}`}
      pressed={pressed}
      variant="white"
      className={className}
      onClick={() => {
        const nowSaved = toggle(productId, price);
        setPopKey((k) => k + 1);
        if (nowSaved) toast("Disimpan ke Tersimpan");
      }}
    >
      <span
        key={popKey}
        className={cn("grid place-items-center", popKey > 0 && "pop", pressed && "text-rasp")}
      >
        <IconHeart size={20} filled={pressed} />
      </span>
    </IconButton>
  );
}
