"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import type { CatalogFilters } from "@/lib/schemas/filters";
import { FilterPanel, useFilterNavigation, type FacetOption } from "./filter-panel";

/** Filter di mobile: tombol membuka bottom sheet dengan grup yang sama (DESIGN 5.2). */
export function FilterSheet({
  filters,
  categories,
  brands,
  total,
  activeCount,
}: {
  filters: CatalogFilters;
  categories: FacetOption[];
  brands: FacetOption[];
  total: number;
  activeCount: number;
}) {
  const [open, setOpen] = useState(false);
  const { go } = useFilterNavigation("/katalog", filters);
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="lg:hidden">
        Filter{activeCount > 0 ? ` (${activeCount})` : ""}
      </Button>
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title="Filter"
        side="bottom"
        footer={
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() =>
                go({
                  brand: undefined,
                  category: undefined,
                  min: undefined,
                  max: undefined,
                  size: undefined,
                })
              }
            >
              Reset
            </Button>
            <Button fullWidth onClick={() => setOpen(false)}>
              Show {total} items
            </Button>
          </div>
        }
      >
        <div className="px-5 py-2">
          <FilterPanel filters={filters} categories={categories} brands={brands} />
        </div>
      </Sheet>
    </>
  );
}
