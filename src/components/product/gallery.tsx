"use client";

import { ViewTransition, useState } from "react";
import { HandNote } from "@/components/brand/hand-note";
import { Ring } from "@/components/brand/ring";
import { Badge, type BadgeKind } from "@/components/ui/badge";
import { ProductImage } from "@/components/catalog/product-image";
import { FavoriteButton } from "@/components/catalog/favorite-button";
import { cn } from "@/lib/cn";
import type { ProductDetail } from "@/lib/queries/products";

/** Galeri: thumbnail vertikal di desktop, geser horizontal di mobile. Ring dan catatan tangan milik tiap foto. */
export function Gallery({
  product,
  badges,
}: {
  product: ProductDetail;
  badges: { label: string; kind: BadgeKind }[];
}) {
  const [index, setIndex] = useState(0);
  const images = product.images;
  const current = images[index];
  const name = `${product.brand.name} ${product.name}`;

  if (!current) {
    return (
      <div className="bg-bone text-muted grid aspect-[4/5] place-items-center rounded-xl text-[14px]">
        Foto belum ada
      </div>
    );
  }
  return (
    <div className="flex flex-col md:grid md:grid-cols-[84px_1fr] md:gap-4">
      <ul
        className="no-scrollbar order-2 mt-3 flex gap-2 overflow-x-auto md:order-1 md:mt-0 md:flex-col md:overflow-visible"
        aria-label="Pilih foto"
      >
        {images.map((img, i) => (
          <li key={img.id} className="shrink-0">
            <button
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Foto ${i + 1} dari ${images.length}`}
              aria-current={i === index}
              className={cn(
                "bg-bone relative block aspect-[4/5] w-[68px] overflow-hidden rounded-sm border-2 md:w-[84px]",
                i === index ? "border-ink" : "border-transparent",
              )}
            >
              <ProductImage path={img.path} alt="" sizes="84px" />
            </button>
          </li>
        ))}
      </ul>
      <ViewTransition name={`product-${product.id}`} share="morph" default="none">
        <div className="bg-bone relative order-1 aspect-[4/5] overflow-hidden rounded-xl md:order-2">
          <ProductImage
            key={current.id}
            path={current.path}
            blur={current.blur}
            alt={current.alt ?? name}
            sizes="(min-width: 768px) 46vw, 100vw"
            priority={index === 0}
          />
          <Ring box={current.ring} className="text-white" />
          <HandNote text={current.handNote} className="bottom-[8%] left-[6%]" />
          <div className="absolute top-4 left-4 flex flex-wrap gap-1.5">
            {badges.map((b) => (
              <Badge key={b.label} kind={b.kind}>
                {b.label}
              </Badge>
            ))}
          </div>
          <FavoriteButton
            productId={product.id}
            name={name}
            price={product.price.effective}
            className="absolute top-4 right-4"
          />
        </div>
      </ViewTransition>
    </div>
  );
}
