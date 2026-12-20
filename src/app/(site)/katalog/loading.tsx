import { ProductGridSkeleton } from "@/components/catalog/product-grid";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div
      className="mx-auto max-w-[1440px] px-[var(--gutter)] py-10"
      aria-busy="true"
      aria-live="polite"
    >
      <span className="sr-only">Memuat…</span>
      <Skeleton className="h-12 w-64" />
      <div className="mt-10">
        <ProductGridSkeleton count={8} />
      </div>
    </div>
  );
}
