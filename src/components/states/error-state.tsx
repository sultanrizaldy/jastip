import type { ReactNode } from "react";
import { Ring } from "@/components/brand/ring";
import { Reveal } from "@/components/brand/reveal";
import { cn } from "@/lib/cn";

/** Halaman galat: angka besar dengan ring tangan, penjelasan, dan aksi. Kode referensi untuk 500. */
export function ErrorState({
  code,
  title,
  children,
  action,
  reference,
  className,
}: {
  code: "404" | "500" | string;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  /** Kode referensi yang bisa disebut pembeli ke admin. */
  reference?: string;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "mx-auto flex max-w-lg flex-col items-center gap-5 px-4 py-20 text-center",
        className,
      )}
    >
      <Reveal className="relative inline-block px-10 py-4">
        <span
          aria-hidden="true"
          className="font-display text-[120px] leading-none font-semibold md:text-[160px]"
        >
          {code}
        </span>
        <Ring
          box={{ x: 0, y: 0, w: 100, h: 100 }}
          className="[&_path]:stroke-rasp"
          strokeWidth={3}
        />
      </Reveal>
      <h1 className="font-display text-[30px] leading-tight font-semibold md:text-[38px]">
        {title}
      </h1>
      {children ? <p className="text-ink-soft text-[15px] leading-relaxed">{children}</p> : null}
      {reference ? (
        <p className="rounded-pill bg-bone text-muted px-4 py-1.5 text-[12px]">
          Kode referensi: <span className="text-ink font-bold tabular-nums">{reference}</span>
        </p>
      ) : null}
      {action ? <div className="mt-1 flex flex-wrap justify-center gap-3">{action}</div> : null}
    </section>
  );
}
