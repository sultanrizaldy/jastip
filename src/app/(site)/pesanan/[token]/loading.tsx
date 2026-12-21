import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div
      className="mx-auto w-full max-w-[1100px] px-5 py-8 md:px-8 md:py-12"
      role="status"
      aria-label="Memuat pesanan"
    >
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-3 h-10 w-64" />
      <Skeleton className="mt-4 h-6 w-36" rounded="rounded-full" />
      <div className="mt-8 space-y-5">
        {[0, 1].map((i) => (
          <div key={i} className="flex gap-3.5">
            <Skeleton className="size-16" rounded="rounded-[16px]" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
      <Skeleton className="mt-6 h-24 w-full" rounded="rounded-[22px]" />
    </div>
  );
}
