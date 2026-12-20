import { cn } from "@/lib/cn";

/**
 * Catatan tulisan tangan di atas foto (DESIGN 3.2). Reenie Beanie, miring, putih.
 * Teks diisi admin. Dekoratif, jadi disembunyikan dari pembaca layar.
 */
export function HandNote({
  text,
  rotate = -6,
  className,
}: {
  text: string | null | undefined;
  rotate?: number;
  className?: string;
}) {
  if (!text?.trim()) return null;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "hand-reveal font-hand pointer-events-none absolute text-[34px] leading-[0.95] text-white md:text-[44px]",
        className,
      )}
      style={{ transform: `rotate(${rotate}deg)`, textShadow: "0 1px 6px rgba(21,16,19,.55)" }}
    >
      {text}
    </span>
  );
}
