import Link from "next/link";
import { ProductImage } from "@/components/catalog/product-image";

export interface Highlight {
  label: string;
  href: string;
  tone: "blush" | "lav" | "butter" | "bone";
  imagePath?: string | null;
}

const TONES = { blush: "bg-blush", lav: "bg-lav", butter: "bg-butter", bone: "bg-bone" } as const;

/** Lingkaran pintasan gaya story. Gulir horizontal di mobile. */
export function Highlights({ items }: { items: Highlight[] }) {
  return (
    <nav aria-label="Pintasan" className="mx-auto max-w-[1440px] px-[var(--gutter)] py-6">
      <ul className="no-scrollbar flex gap-5 overflow-x-auto md:justify-center md:gap-8">
        {items.map((h) => (
          <li key={h.label} className="shrink-0">
            <Link
              href={h.href}
              className="group flex w-[76px] flex-col items-center gap-2 md:w-[96px]"
            >
              <span
                className={`${TONES[h.tone]} border-ink relative grid size-[68px] place-items-center overflow-hidden rounded-full border transition-transform group-hover:-translate-y-1 motion-reduce:transform-none md:size-[88px]`}
              >
                {h.imagePath ? (
                  <ProductImage path={h.imagePath} alt="" sizes="88px" />
                ) : (
                  <span className="font-display text-[22px] font-semibold italic md:text-[28px]">
                    {h.label.charAt(0)}
                  </span>
                )}
              </span>
              <span className="text-center text-[12px] font-semibold">{h.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
