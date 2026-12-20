import { cn } from "@/lib/cn";

export interface RingBox {
  /** Persen (0-100) dari lebar/tinggi foto. */
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Ring: lingkaran coretan tangan di sekeliling label diskon pada foto (DESIGN 3.1).
 * Posisinya data per foto yang ditandai admin, tidak pernah ditebak. Tanpa `box`, tidak dirender.
 * Dekoratif: informasi diskon tetap ada sebagai badge teks.
 */
export function Ring({
  box,
  className,
  strokeWidth = 3,
}: {
  box: RingBox | null | undefined;
  className?: string;
  strokeWidth?: number;
}) {
  if (!box) return null;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className={cn("pointer-events-none absolute", className)}
      style={{
        left: `${box.x}%`,
        top: `${box.y}%`,
        width: `${box.w}%`,
        height: `${box.h}%`,
        overflow: "visible",
      }}
    >
      {/* Elips sedikit tidak rapat, seperti digambar dengan pena. */}
      <path
        pathLength={1}
        className="draw-path"
        d="M50 3C77 1 98 22 97 50C96 78 75 98 48 97C21 96 2 76 3 49C4 24 24 5 54 6"
        fill="none"
        stroke="#fff"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
