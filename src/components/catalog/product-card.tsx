import Link from "next/link";
import { ViewTransition } from "react";
import { cn } from "@/lib/cn";
import { CARD_IMAGE_SIZES, productAlt } from "@/lib/images";
import type { ProductCardData } from "@/lib/queries/products";
import { BADGE_LABELS, Badge, type BadgeKind } from "@/components/ui/badge";
import { FavoriteButton } from "./favorite-button";
import { PriceBlock } from "./price";
import { ProductImage } from "./product-image";
import { QuickAddButton } from "./quick-add-button";

/** Bingkai foto yang ikut morph ke halaman produk bila `name` diberikan (DESIGN 6, shared element). */
function PhotoFrame({ name, children }: { name?: string; children: React.ReactNode }) {
  if (!name) return children;
  return (
    <ViewTransition name={name} share="morph" default="none">
      {children}
    </ViewTransition>
  );
}

/**
 * Kartu produk (DESIGN 4.4): foto 4:5, hati kanan atas, quick-add kanan bawah, badge kiri atas,
 * lalu merek, nama, warna, harga, dan hemat. Habis: foto dipudarkan + badge Sold out, quick-add diganti "Notify me" (tautan ke halaman produk).
 * Tombol berada di luar tautan supaya tidak ada elemen interaktif bersarang; tautan foto
 * disembunyikan dari pembaca layar karena tautan teks sudah mewakilinya.
 */
export function ProductCard({
  product,
  priority = false,
  transitionName,
  className,
}: {
  product: ProductCardData;
  priority?: boolean;
  /** Nama view transition foto untuk morph ke halaman produk. Harus unik di halaman (mis. `product-{id}` di katalog). */
  transitionName?: string;
  className?: string;
}) {
  const soldOut = product.status === "sold_out";
  const href = `/produk/${product.slug}`;
  const fullName = `${product.brand.name} ${product.name}`;
  const alt = productAlt(
    { brand: product.brand.name, name: product.name, color: product.color },
    product.cover?.alt,
  );

  const badges: { kind: BadgeKind; label: string }[] = [];
  if (soldOut) badges.push({ kind: "soldOut", label: "Sold out" });
  else {
    if (product.price.discountPct)
      badges.push({ kind: "off", label: `−${product.price.discountPct}%` });
    for (const b of product.badges) {
      const m = BADGE_LABELS[b];
      if (m && m.kind !== "under") badges.push(m);
    }
  }

  return (
    <article
      className={cn(
        "group/card relative transition-transform duration-[var(--dur-base)] ease-[var(--ease-out)] motion-safe:hover:-translate-y-1",
        className,
      )}
    >
      <PhotoFrame name={transitionName}>
        <div className="bg-bone group-hover/card:shadow-float relative aspect-[4/5] overflow-hidden rounded-lg transition-shadow duration-[var(--dur-base)]">
          <Link href={href} tabIndex={-1} aria-hidden="true" className="absolute inset-0">
            {product.cover ? (
              <ProductImage
                path={product.cover.path}
                blur={product.cover.blur}
                alt={alt}
                sizes={CARD_IMAGE_SIZES}
                priority={priority}
                className={cn(
                  "object-cover transition-transform duration-[600ms] ease-[var(--ease-out)] motion-safe:group-hover/card:scale-105",
                  soldOut && "opacity-55",
                )}
              />
            ) : (
              <span className="text-muted grid h-full place-items-center text-[12px]">
                Foto belum ada
              </span>
            )}
          </Link>
          {badges.length ? (
            <div className="pointer-events-none absolute top-3 right-14 left-3 flex flex-wrap gap-1.5">
              {badges.slice(0, 2).map((b) => (
                <Badge key={b.label} kind={b.kind}>
                  {b.label}
                </Badge>
              ))}
            </div>
          ) : null}
          <FavoriteButton
            productId={product.id}
            name={fullName}
            price={product.price.effective}
            className="absolute top-3 right-3"
          />
          <div className="absolute right-3 bottom-3">
            {soldOut ? (
              <Link
                href={`${href}#notify`}
                aria-label={`Notify me soal ${fullName}`}
                className="rounded-pill border-ink text-ink hover:bg-bone inline-flex h-11 items-center border bg-white px-4 text-[11px] font-bold tracking-[0.12em] uppercase transition-colors duration-[var(--dur-fast)]"
              >
                Notify me
              </Link>
            ) : (
              <QuickAddButton product={product} />
            )}
          </div>
        </div>
      </PhotoFrame>

      <Link href={href} className="block rounded-md px-1 pt-3.5 pb-1">
        <span className="text-muted block text-[11px] font-bold tracking-[0.14em] uppercase">
          {product.brand.name}
        </span>
        <h3 className="font-display mt-1 line-clamp-2 text-[24px] leading-[1.02] font-semibold md:text-[30px]">
          {product.name}
        </h3>
        {product.color ? (
          <span className="text-muted mt-1 block text-[13px]">{product.color}</span>
        ) : null}
        <PriceBlock price={product.price} size="sm" className="mt-2.5" />
      </Link>
    </article>
  );
}
