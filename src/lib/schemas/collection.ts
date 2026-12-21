import { z } from "zod";

const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);
const optText = (max: number, label: string) =>
  z.preprocess(blank, z.string().trim().max(max, `${label} maksimal ${max} karakter.`).nullable());
const optInt = (min: number, max: number, label: string) =>
  z.preprocess(
    blank,
    z.coerce
      .number(`${label} harus angka.`)
      .int(`${label} harus bilangan bulat.`)
      .min(min, `${label} minimal ${min}.`)
      .max(max, `${label} maksimal ${max}.`)
      .nullable(),
  );
const dateOrNull = z.preprocess(blank, z.iso.datetime({ offset: true }).nullable());

/** Koleksi kampanye (ADMIN 9): manual (pilih barang) atau pintar (aturan). */
export const collectionInputSchema = z
  .object({
    title: z.string().trim().min(1, "Judul wajib diisi.").max(60, "Judul maksimal 60 karakter."),
    slug: z
      .string()
      .trim()
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slug hanya huruf kecil, angka, dan tanda hubung."),
    subtitle: optText(140, "Subjudul"),
    kind: z.enum(["manual", "smart"]),
    productIds: z.array(z.uuid()).max(300, "Maksimal 300 barang per koleksi.").default([]),
    brandIds: z.array(z.uuid()).max(20).default([]),
    categoryIds: z.array(z.uuid()).max(20).default([]),
    priceMax: optInt(1000, 100_000_000, "Harga maksimal"),
    minSavePct: optInt(1, 100, "Hemat minimal"),
    onlyNewDays: optInt(1, 365, "Barang baru"),
    startsAt: dateOrNull.default(null),
    endsAt: dateOrNull.default(null),
    isActive: z.boolean().default(false),
    sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
    seoTitle: optText(70, "Judul SEO"),
    seoDescription: optText(160, "Deskripsi SEO"),
  })
  .superRefine((v, ctx) => {
    if (v.startsAt && v.endsAt && Date.parse(v.endsAt) <= Date.parse(v.startsAt))
      ctx.addIssue({ code: "custom", path: ["endsAt"], message: "Berakhir harus setelah mulai." });
    if (v.kind === "smart" && collectionRule(v) === null)
      ctx.addIssue({
        code: "custom",
        path: ["brandIds"],
        message: "Koleksi pintar butuh minimal satu aturan.",
      });
  });
export type CollectionInput = z.infer<typeof collectionInputSchema>;

/** Aturan untuk kolom `collections.rule`; null bila kosong. Kunci mengikuti `CollectionRule`. */
export function collectionRule(
  v: Pick<CollectionInput, "brandIds" | "categoryIds" | "priceMax" | "minSavePct" | "onlyNewDays">,
): Record<string, unknown> | null {
  const rule: Record<string, unknown> = {};
  if (v.brandIds.length) rule.brand_ids = v.brandIds;
  if (v.categoryIds.length) rule.category_ids = v.categoryIds;
  if (v.priceMax) rule.price_max = v.priceMax;
  if (v.minSavePct) rule.min_save_pct = v.minSavePct;
  if (v.onlyNewDays) rule.only_new_days = v.onlyNewDays;
  return Object.keys(rule).length ? rule : null;
}
