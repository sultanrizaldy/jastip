"use client";

import { IconButton } from "@/components/ui/button";
import { IconCheck, IconPlus } from "@/components/ui/icons";
import { toast } from "@/components/ui/toast";
import { useFlash } from "@/lib/use-flash";
import { useTitipan } from "@/stores/titipan";
import type { ProductCardData } from "@/lib/queries/products";

/** Quick-add (+) di kartu. Menambah satu barang tanpa ukuran ("tanya admin"); ukuran diisi di drawer Titipan. */
export function QuickAddButton({
  product,
  onViewTitipan,
}: {
  product: ProductCardData;
  onViewTitipan?: () => void;
}) {
  const add = useTitipan((s) => s.add);
  const [added, flash] = useFlash();
  return (
    <IconButton
      label={`Add ${product.name} to Titipan`}
      variant="solid"
      onClick={() => {
        const result = add({
          productId: product.id,
          slug: product.slug,
          brand: product.brand.name,
          name: product.name,
          color: product.color,
          size: null,
          hintPrice: product.price.effective,
          coverPath: product.cover?.path ?? null,
        });
        if (result === "full")
          toast("Titipan penuh (maks 30 barang). Kirim dulu, lalu tambah lagi.");
        else {
          flash();
          toast(
            result === "merged" ? "Jumlah ditambah di Titipan" : "Added to Titipan",
            onViewTitipan ? { label: "View", onClick: onViewTitipan } : undefined,
          );
        }
      }}
    >
      <span
        key={added ? "added" : "idle"}
        className={added ? "pop grid place-items-center" : "grid place-items-center"}
      >
        {added ? <IconCheck size={20} /> : <IconPlus size={20} />}
      </span>
    </IconButton>
  );
}
