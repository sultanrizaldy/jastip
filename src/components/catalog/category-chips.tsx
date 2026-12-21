import Link from "next/link";
import { cn } from "@/lib/cn";

/** Baris chip kategori berupa tautan (server): "Semua" lalu tiap kategori. Satu kategori aktif sekali waktu. */
export function CategoryChips({
  items,
  activeSlug,
  hrefFor,
  label = "Kategori",
}: {
  items: { slug: string; name: string }[];
  activeSlug?: string;
  hrefFor: (slug: string | undefined) => string;
  label?: string;
}) {
  const chip = (active: boolean) =>
    cn(
      "rounded-pill inline-flex h-11 items-center border px-4 text-[12px] font-semibold tracking-[0.04em] whitespace-nowrap transition-colors duration-[var(--dur-fast)]",
      active
        ? "border-ink bg-ink text-white"
        : "border-line-strong text-ink hover:bg-bone bg-white",
    );
  return (
    <nav aria-label={label}>
      <ul className="flex [scrollbar-width:none] gap-2 overflow-x-auto pb-1">
        <li>
          <Link
            href={hrefFor(undefined)}
            aria-current={!activeSlug ? "true" : undefined}
            className={chip(!activeSlug)}
            scroll={false}
          >
            Semua
          </Link>
        </li>
        {items.map((c) => (
          <li key={c.slug}>
            <Link
              href={hrefFor(c.slug)}
              aria-current={activeSlug === c.slug ? "true" : undefined}
              className={chip(activeSlug === c.slug)}
              scroll={false}
            >
              {c.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
