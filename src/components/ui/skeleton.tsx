import { cn } from "@/lib/cn";

/** Skeleton dengan ukuran akhir supaya layout tidak melompat. Kilau 1,4 dtk (datar bila reduced motion). */
export function Skeleton({
  className,
  rounded = "rounded-sm",
}: {
  className?: string;
  rounded?: string;
}) {
  return <div aria-hidden="true" className={cn("skeleton", rounded, className)} />;
}
