"use client";

import { IconBag } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { useHydrated } from "@/lib/use-hydrated";
import { selectCount, useTitipan } from "@/stores/titipan";
import { useUi } from "@/stores/ui";

/** Tombol "Titipan" di header dengan hitungan. Membuka drawer Titipan. */
export function TitipanButton({ className }: { className?: string }) {
  const hydrated = useHydrated();
  const count = useTitipan(selectCount);
  const open = useUi((s) => s.setTitipanOpen);
  const shown = hydrated ? count : 0;
  return (
    <button
      type="button"
      onClick={() => open(true)}
      className={cn(
        "rounded-pill bg-ink hover:bg-ink-soft inline-flex min-h-11 items-center gap-2 px-4 text-[13px] font-bold tracking-[0.1em] text-white uppercase min-[420px]:px-5",
        className,
      )}
    >
      <IconBag size={18} />
      <span className="max-[420px]:sr-only">Titipan</span>
      <span
        key={shown}
        className={cn(
          "grid size-6 place-items-center rounded-full text-[12px] tracking-normal",
          shown > 0 ? "bg-rasp pop text-white" : "bg-white/20 text-white",
        )}
      >
        <span aria-hidden="true">{shown}</span>
        <span className="sr-only">, {shown} barang</span>
      </span>
    </button>
  );
}
