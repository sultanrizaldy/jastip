import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Keadaan kosong: judul serif dengan satu kata miring, penjelasan, dan satu aksi. */
export function EmptyState({
  title,
  accent,
  children,
  action,
  className,
}: {
  title: string;
  /** Kata miring berwarna di akhir judul. */
  accent?: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-16 text-center",
        className,
      )}
    >
      <h2 className="font-display text-[34px] leading-[1.02] font-semibold md:text-[44px]">
        {title} {accent ? <i className="text-rasp">{accent}</i> : null}
      </h2>
      {children ? <p className="text-ink-soft text-[15px] leading-relaxed">{children}</p> : null}
      {action ? <div className="mt-2 flex flex-wrap justify-center gap-3">{action}</div> : null}
    </section>
  );
}
