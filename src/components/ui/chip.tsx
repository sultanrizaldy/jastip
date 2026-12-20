import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { IconClose } from "./icons";

/** Chip filter: pil, off (garis) atau on (ink penuh). Kontrol toggle, jadi memakai aria-pressed. */
export function Chip({
  selected = false,
  children,
  className,
  ...rest
}: { selected?: boolean; children: ReactNode; className?: string } & Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "className" | "children"
>) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "rounded-pill inline-flex h-11 items-center border px-4 text-[12px] font-semibold tracking-[0.04em] whitespace-nowrap transition-colors duration-[var(--dur-fast)]",
        selected
          ? "border-ink bg-ink text-white"
          : "border-line-strong text-ink hover:bg-bone bg-white",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/** Chip aktif yang bisa dihapus, mis. "Brand: Nike ×". */
export function RemovableChip({
  children,
  onRemove,
  className,
}: {
  children: ReactNode;
  onRemove: () => void;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "rounded-pill border-ink bg-ink inline-flex h-11 items-center gap-1 border pr-1.5 pl-4 text-[12px] font-semibold text-white",
        className,
      )}
    >
      {children}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Hapus filter ${typeof children === "string" ? children : ""}`.trim()}
        className="inline-grid size-8 place-items-center rounded-full hover:bg-white/15"
      >
        <IconClose size={14} />
      </button>
    </span>
  );
}
