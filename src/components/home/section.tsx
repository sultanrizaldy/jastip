import Link from "next/link";
import { cn } from "@/lib/cn";

/** Kepala section: eyebrow, judul serif (satu kata miring), tautan "View all". */
export function SectionHead({
  eyebrow,
  title,
  italic,
  href,
  hrefLabel = "View all",
  className,
}: {
  eyebrow?: string;
  title: string;
  /** Kata di dalam `title` yang dimiringkan dan diberi warna rasp. */
  italic?: string;
  href?: string;
  hrefLabel?: string;
  className?: string;
}) {
  const parts = italic && title.includes(italic) ? title.split(italic) : [title];
  return (
    <div className={cn("mb-6 flex items-end justify-between gap-4 md:mb-10", className)}>
      <div>
        {eyebrow ? (
          <p className="text-rasp mb-2 text-[11px] font-bold tracking-[0.14em] uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="font-display text-[34px] leading-[0.98] font-semibold md:text-[52px]">
          {parts[0]}
          {parts.length > 1 ? <i className="text-rasp">{italic}</i> : null}
          {parts[1]}
        </h2>
      </div>
      {href ? (
        <Link
          href={href}
          className="inline-flex min-h-11 shrink-0 items-center text-[13px] font-bold tracking-[0.1em] uppercase underline underline-offset-4"
        >
          {hrefLabel}
        </Link>
      ) : null}
    </div>
  );
}

export function Section({
  children,
  id,
  className,
  tone,
}: {
  children: React.ReactNode;
  id?: string;
  className?: string;
  tone?: "bone";
}) {
  return (
    <section id={id} className={cn("py-12 md:py-20", tone === "bone" && "bg-bone", className)}>
      <div className="mx-auto max-w-[1440px] px-[var(--gutter)]">{children}</div>
    </section>
  );
}
