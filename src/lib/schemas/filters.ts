import { z } from "zod";

export const SORT_VALUES = ["new", "price_asc", "price_desc", "save"] as const;
export type CatalogSort = (typeof SORT_VALUES)[number];

export const PAGE_SIZE = 24;

const csv = z
  .string()
  .transform((v) =>
    v
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  )
  .pipe(z.array(z.string().regex(/^[a-z0-9-]{1,60}$/)).max(20));

const optionalInt = z.coerce.number().int().min(0).max(100_000_000);

/** Filter katalog dari query string. Nilai tak valid dibuang diam-diam, bukan membuat halaman error. */
export const catalogFiltersSchema = z.object({
  q: z.string().trim().max(80).optional(),
  brand: csv.optional(),
  category: csv.optional(),
  size: z
    .string()
    .transform((v) =>
      v
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    )
    .pipe(z.array(z.string().max(20)).max(20))
    .optional(),
  min: optionalInt.optional(),
  max: optionalInt.optional(),
  sort: z.enum(SORT_VALUES).default("new"),
  page: z.coerce.number().int().min(1).max(500).default(1),
});

export type CatalogFilters = z.infer<typeof catalogFiltersSchema>;

type RawParams = Record<string, string | string[] | undefined>;

/** Mengubah `searchParams` Next.js menjadi filter bersih. Tiap kunci divalidasi sendiri. */
export function parseCatalogFilters(raw: RawParams): CatalogFilters {
  const pick = (key: string): string | undefined => {
    const v = raw[key];
    return Array.isArray(v) ? v[0] : v;
  };
  const out: Record<string, unknown> = {};
  for (const key of ["q", "brand", "category", "size", "min", "max", "sort", "page"] as const) {
    const value = pick(key);
    if (value === undefined || value === "") continue;
    if (catalogFiltersSchema.shape[key].safeParse(value).success) out[key] = value;
  }
  return catalogFiltersSchema.parse(out);
}

/** Kebalikannya: filter menjadi query string yang stabil (kunci terurut, nilai default dihilangkan). */
export function serializeCatalogFilters(f: Partial<CatalogFilters>): string {
  const params = new URLSearchParams();
  if (f.q) params.set("q", f.q);
  if (f.brand?.length) params.set("brand", [...f.brand].sort().join(","));
  if (f.category?.length) params.set("category", [...f.category].sort().join(","));
  if (f.size?.length) params.set("size", [...f.size].sort().join(","));
  if (f.min !== undefined) params.set("min", String(f.min));
  if (f.max !== undefined) params.set("max", String(f.max));
  if (f.sort && f.sort !== "new") params.set("sort", f.sort);
  if (f.page && f.page > 1) params.set("page", String(f.page));
  return params.toString();
}
