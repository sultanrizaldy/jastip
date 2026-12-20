import { z } from "zod";

export const TAXONOMY_KINDS = ["brand", "kategori", "tag"] as const;
export type TaxonomyKind = (typeof TAXONOMY_KINDS)[number];

export const TAXONOMY_LABELS: Record<TaxonomyKind, { plural: string; singular: string }> = {
  brand: { plural: "Brand", singular: "brand" },
  kategori: { plural: "Kategori", singular: "kategori" },
  tag: { plural: "Tag", singular: "tag" },
};

export const isTaxonomyKind = (v: string): v is TaxonomyKind =>
  (TAXONOMY_KINDS as readonly string[]).includes(v);

const slug = z
  .string()
  .trim()
  .min(1, "Slug wajib diisi.")
  .max(100)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slug hanya huruf kecil, angka, dan tanda hubung.");

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Maksimal ${max} karakter.`)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional()
    .transform((v) => v ?? null);

export const brandInputSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi.").max(80, "Maksimal 80 karakter."),
  slug,
  tenantNote: optionalText(200),
  isFeatured: z.boolean().default(false),
  description: optionalText(1000),
});
export type BrandInput = z.infer<typeof brandInputSchema>;

export const categoryInputSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi.").max(60, "Maksimal 60 karakter."),
  slug,
  parentId: z.uuid().nullable().optional().default(null),
  description: optionalText(1000),
});
export type CategoryInput = z.infer<typeof categoryInputSchema>;

export const TAG_KINDS = ["style", "badge", "campaign"] as const;
export const TAG_KIND_LABELS: Record<(typeof TAG_KINDS)[number], string> = {
  style: "Gaya",
  badge: "Lencana",
  campaign: "Kampanye",
};
export const tagInputSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi.").max(40, "Maksimal 40 karakter."),
  slug,
  kind: z.enum(TAG_KINDS).default("style"),
});
export type TagInput = z.infer<typeof tagInputSchema>;
