import type { ProductCardData } from "@/lib/queries/products";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { ProductCard } from "./product-card";

const grid =
  "grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-5 md:gap-y-12 xl:grid-cols-4 min-[1600px]:grid-cols-5";

/** Grid produk: 2 kolom mobile, 3 tablet/laptop, 4-5 desktop (DESIGN 2.4). Dua baris pertama dimuat prioritas. */
export function ProductGrid({
  products,
  className,
}: {
  products: ProductCardData[];
  className?: string;
}) {
  return (
    <ul className={cn(grid, className)}>
      {products.map((p, i) => (
        <li key={p.id}>
          <ProductCard product={p} priority={i < 4} transitionName={`product-${p.id}`} />
        </li>
      ))}
    </ul>
  );
}

/** Skeleton kartu dengan ukuran akhir (foto 4:5 + tiga baris teks). */
export function ProductCardSkeleton() {
  return (
    <div aria-hidden="true">
      <Skeleton className="aspect-[4/5] w-full" rounded="rounded-lg" />
      <div className="space-y-2 px-1 pt-3.5">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-7 w-4/5" />
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="h-5 w-1/2" />
      </div>
    </div>
  );
}

export function ProductGridSkeleton({
  count = 8,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div role="status" aria-label="Memuat produk" className={cn(grid, className)}>
      {Array.from({ length: count }, (_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}
