import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Bingkai putih miring dengan bayangan `float` (DESIGN 3.5). Rotasi ±4-6°. */
export function Polaroid({
  children,
  rotate = -4,
  className,
}: {
  children: ReactNode;
  rotate?: number;
  className?: string;
}) {
  return (
    <div
      className={cn("shadow-float rounded-md bg-white p-[7px]", className)}
      style={{ transform: `rotate(${rotate}deg)` }}
    >
      <div className="relative overflow-hidden rounded-[17px]">{children}</div>
    </div>
  );
}
