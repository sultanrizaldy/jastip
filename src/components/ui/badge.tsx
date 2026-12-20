import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type BadgeKind =
  "new" | "off" | "save" | "lastCall" | "restock" | "preorder" | "soldOut" | "under";

const styles: Record<BadgeKind, string> = {
  new: "bg-ink text-white",
  off: "bg-rasp text-white",
  save: "bg-rasp text-white",
  lastCall: "bg-butter text-ink",
  restock: "border border-ink bg-white text-ink",
  preorder: "bg-lav text-ink",
  soldOut: "bg-line text-muted",
  under: "bg-blush text-ink",
};

/** Badge pil (label 11/700 kapital). Warna bukan satu-satunya penanda: selalu ada teks. */
export function Badge({
  kind,
  children,
  className,
}: {
  kind: BadgeKind;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "rounded-pill inline-flex h-6 items-center px-2.5 text-[11px] leading-none font-bold tracking-[0.14em] whitespace-nowrap uppercase",
        styles[kind],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Peta badge otomatis dari data (`badges_effective`) ke tampilan. */
export const BADGE_LABELS: Record<string, { kind: BadgeKind; label: string }> = {
  new: { kind: "new", label: "New" },
  restock: { kind: "restock", label: "Restock" },
  pre_order: { kind: "preorder", label: "Pre-order" },
  last_call: { kind: "lastCall", label: "Last call" },
  under_1_5jt: { kind: "under", label: "Under 1.5jt" },
};
