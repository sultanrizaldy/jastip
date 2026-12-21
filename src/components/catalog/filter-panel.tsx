"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Accordion } from "@/components/ui/accordion";
import { Checkbox } from "@/components/ui/controls";
import { serializeCatalogFilters, type CatalogFilters } from "@/lib/schemas/filters";

export interface FacetOption {
  slug: string;
  name: string;
}

/** Ukuran yang bisa difilter: sepatu dan sandal (EU), pakaian. Tas tidak punya ukuran. */
const SIZE_GROUPS = [
  {
    label: "Sepatu dan sandal (EU)",
    sizes: ["36", "37", "38", "39", "40", "41", "42", "43", "44", "45"],
  },
  { label: "Pakaian", sizes: ["S", "M", "L", "XL"] },
] as const;

const PRICE_PRESETS = [
  { label: "Under Rp500rb", min: undefined, max: 500_000 },
  { label: "Rp500rb – 1jt", min: 500_000, max: 1_000_000 },
  { label: "Rp1jt – 1,5jt", min: 1_000_000, max: 1_500_000 },
  { label: "Above Rp1,5jt", min: 1_500_000, max: undefined },
] as const;

/** Menjadikan filter sebagai URL (sumber kebenaran). Mengubah filter selalu kembali ke halaman 1. */
export function useFilterNavigation(basePath: string, filters: CatalogFilters) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const go = (next: Partial<CatalogFilters>) => {
    const qs = serializeCatalogFilters({ ...filters, ...next, page: 1 });
    start(() => router.replace(qs ? `${basePath}?${qs}` : basePath, { scroll: false }));
  };
  return { go, pending };
}

function toggle(list: string[] | undefined, value: string): string[] | undefined {
  const cur = list ?? [];
  const next = cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value];
  return next.length ? next : undefined;
}

/** Isi filter (dipakai sidebar desktop dan bottom sheet mobile). */
export function FilterPanel({
  filters,
  categories,
  brands,
  basePath = "/katalog",
}: {
  filters: CatalogFilters;
  categories: FacetOption[];
  brands: FacetOption[];
  basePath?: string;
}) {
  const { go, pending } = useFilterNavigation(basePath, filters);
  const priceKey = `${filters.min ?? ""}-${filters.max ?? ""}`;
  return (
    <div
      aria-busy={pending}
      className={pending ? "opacity-70 transition-opacity" : "transition-opacity"}
    >
      <Accordion
        multiple
        defaultOpen={["category", "size", "brand", "price"]}
        items={[
          {
            id: "category",
            title: "Category",
            content: (
              <div role="group" aria-label="Category">
                {categories.map((c) => (
                  <Checkbox
                    key={c.slug}
                    label={c.name}
                    checked={filters.category?.includes(c.slug) ?? false}
                    onChange={() => go({ category: toggle(filters.category, c.slug) })}
                  />
                ))}
              </div>
            ),
          },
          {
            id: "size",
            title: "Size",
            content: (
              <div className="space-y-4">
                {SIZE_GROUPS.map((g) => (
                  <div key={g.label} role="group" aria-label={g.label}>
                    <p className="text-muted mb-2 text-[12px]">{g.label}</p>
                    <div className="grid grid-cols-5 gap-2">
                      {g.sizes.map((size) => {
                        const on = filters.size?.includes(size) ?? false;
                        return (
                          <button
                            key={size}
                            type="button"
                            aria-pressed={on}
                            onClick={() => go({ size: toggle(filters.size, size) })}
                            className={
                              on
                                ? "border-ink bg-ink inline-flex h-11 items-center justify-center rounded-full border text-[13px] font-semibold text-white"
                                : "border-line-strong hover:bg-bone inline-flex h-11 items-center justify-center rounded-full border bg-white text-[13px] font-semibold"
                            }
                          >
                            {size}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ),
          },
          {
            id: "brand",
            title: "Brand",
            content: (
              <div role="group" aria-label="Brand">
                {brands.map((b) => (
                  <Checkbox
                    key={b.slug}
                    label={b.name}
                    checked={filters.brand?.includes(b.slug) ?? false}
                    onChange={() => go({ brand: toggle(filters.brand, b.slug) })}
                  />
                ))}
              </div>
            ),
          },
          {
            id: "price",
            title: "Price",
            content: (
              <div role="radiogroup" aria-label="Price" key={priceKey}>
                {PRICE_PRESETS.map((p) => (
                  <label
                    key={p.label}
                    className="flex min-h-11 cursor-pointer items-center gap-3 text-[14px]"
                  >
                    <input
                      type="radio"
                      name="price"
                      className="accent-ink size-[18px]"
                      checked={filters.min === p.min && filters.max === p.max}
                      onChange={() => go({ min: p.min, max: p.max })}
                    />
                    {p.label}
                  </label>
                ))}
                {filters.min !== undefined || filters.max !== undefined ? (
                  <button
                    type="button"
                    onClick={() => go({ min: undefined, max: undefined })}
                    className="text-rasp mt-1 inline-flex min-h-11 items-center text-[13px] font-semibold underline underline-offset-4"
                  >
                    Reset harga
                  </button>
                ) : null}
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
