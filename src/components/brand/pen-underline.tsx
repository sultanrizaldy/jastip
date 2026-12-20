import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Kata kunci judul dengan garis pena bergelombang raspberry di bawahnya (DESIGN 3.3). */
export function PenUnderline({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("relative inline-block", className)}>
      {children}
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 200 12"
        preserveAspectRatio="none"
        className="absolute -bottom-[0.12em] left-0 h-[0.16em] w-full overflow-visible"
      >
        <path
          pathLength={1}
          className="draw-path draw-path-fast"
          d="M2 8C30 2 52 11 80 6S130 3 160 7s30 2 38-2"
          fill="none"
          stroke="var(--color-rasp)"
          strokeWidth={3}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </span>
  );
}
