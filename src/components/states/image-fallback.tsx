import { cn } from "@/lib/cn";

/** Pengganti foto yang gagal dimuat. Ukuran mengikuti induknya (mis. kotak 4:5). */
export function ImageFallback({
  label = "Foto belum bisa dimuat",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="img"
      aria-label={label}
      className={cn(
        "bg-bone text-muted grid h-full w-full place-items-center p-4 text-center text-[12px]",
        className,
      )}
    >
      {label}
    </div>
  );
}
