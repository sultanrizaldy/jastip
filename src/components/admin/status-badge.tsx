import { cn } from "@/lib/cn";
import type { ProductStatus } from "@/lib/schemas/admin-filters";

/** Sistem status ADMIN 18.3: hanya token yang ada; warna tidak pernah satu-satunya penanda (ada ikon dan teks). */
const STATUS: Record<ProductStatus, { label: string; cls: string; icon: string }> = {
  available: { label: "Live", cls: "border border-ink bg-white text-ink", icon: "●" },
  draft: { label: "Draft", cls: "bg-butter text-ink", icon: "✎" },
  sold_out: { label: "Sold out", cls: "bg-rasp-tint text-rasp", icon: "✕" },
  hidden: { label: "Hidden", cls: "bg-bone text-muted", icon: "◌" },
  archived: {
    label: "Archived",
    cls: "border border-dashed border-line-strong bg-white text-muted",
    icon: "▢",
  },
};

export function StatusBadge({ status, className }: { status: ProductStatus; className?: string }) {
  const s = STATUS[status];
  return (
    <span
      className={cn(
        "rounded-pill inline-flex h-7 items-center gap-1.5 px-3 text-[12px] font-bold whitespace-nowrap",
        s.cls,
        className,
      )}
    >
      <span aria-hidden="true">{s.icon}</span>
      {s.label}
    </span>
  );
}

export const STATUS_LABELS: Record<ProductStatus, string> = {
  available: "Live",
  draft: "Draft",
  sold_out: "Sold out",
  hidden: "Hidden",
  archived: "Archived",
};
