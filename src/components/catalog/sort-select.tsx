"use client";

import { SelectField } from "@/components/ui/field";
import type { CatalogFilters } from "@/lib/schemas/filters";
import { useFilterNavigation } from "./filter-panel";

const LABELS = {
  new: "Terbaru",
  save: "Hemat terbesar",
  price_asc: "Harga terendah",
  price_desc: "Harga tertinggi",
} as const;

export function SortSelect({
  filters,
  basePath = "/katalog",
}: {
  filters: CatalogFilters;
  basePath?: string;
}) {
  const { go } = useFilterNavigation(basePath, filters);
  return (
    <SelectField
      label="Urutkan"
      value={filters.sort}
      onChange={(e) => go({ sort: e.target.value as CatalogFilters["sort"] })}
      className="w-[190px]"
    >
      {Object.entries(LABELS).map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </SelectField>
  );
}
