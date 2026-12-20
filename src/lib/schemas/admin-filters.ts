import { z } from "zod";

export const ADMIN_PAGE_SIZE = 50;
export const PRODUCT_STATUSES = ["draft", "available", "sold_out", "hidden", "archived"] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export const ADMIN_SORTS = ["updated", "name", "price", "save", "published"] as const;
export const ADMIN_ISSUES = ["no_photo", "no_ecommerce"] as const;

/** Filter daftar produk admin dari query string. Nilai tak valid dibuang diam-diam. */
export const adminFiltersSchema = z.object({
  q: z.string().trim().max(80).optional(),
  status: z.enum(PRODUCT_STATUSES).optional(),
  issue: z.enum(ADMIN_ISSUES).optional(),
  sort: z.enum(ADMIN_SORTS).default("updated"),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});
export type AdminFilters = z.infer<typeof adminFiltersSchema>;

export function parseAdminFilters(
  raw: Record<string, string | string[] | undefined>,
): AdminFilters {
  const out: Record<string, unknown> = {};
  for (const key of ["q", "status", "issue", "sort", "page"] as const) {
    const v = Array.isArray(raw[key]) ? raw[key][0] : raw[key];
    if (!v) continue;
    if (adminFiltersSchema.shape[key].safeParse(v).success) out[key] = v;
  }
  return adminFiltersSchema.parse(out);
}

export function serializeAdminFilters(f: Partial<AdminFilters>): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.status) p.set("status", f.status);
  if (f.issue) p.set("issue", f.issue);
  if (f.sort && f.sort !== "updated") p.set("sort", f.sort);
  if (f.page && f.page > 1) p.set("page", String(f.page));
  return p.toString();
}
