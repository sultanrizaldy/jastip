import { ProductImage } from "@/components/catalog/product-image";
import type { HighlightItem } from "@/lib/marketing/types";
import { HighlightRing } from "./highlight-ring";

/** Highlight dari admin. 6–10 lingkaran ideal, maks 12; bergulir horizontal bila melebihi lebar. */
export function HighlightsRow({ items }: { items: HighlightItem[] }) {
  if (items.length === 0) return null;
  return (
    <nav aria-label="Pintasan" className="mx-auto max-w-[1440px] px-[var(--gutter)] py-6">
      <ul className="no-scrollbar flex gap-5 overflow-x-auto pt-1 pb-1 md:justify-center md:gap-8">
        {items.map((h) => (
          <li key={h.id} className="shrink-0">
            <HighlightRing
              id={h.id}
              version={h.version}
              href={h.href}
              label={h.label}
              badge={h.badgeText}
            >
              <ProductImage path={h.imagePath} bucket="marketing-assets" alt="" sizes="92px" />
            </HighlightRing>
          </li>
        ))}
      </ul>
    </nav>
  );
}
