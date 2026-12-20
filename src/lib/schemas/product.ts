import { z } from "zod";

export const BADGES = ["new", "restock", "pre_order", "last_call", "under_1_5jt"] as const;
export const PRODUCT_STATUSES = ["draft", "available", "sold_out", "hidden", "archived"] as const;
export const STOCK_STATES = ["in_stock", "limited", "out"] as const;

const rupiah = z.number().int().min(0).max(1_000_000_000);
const slug = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slug hanya huruf kecil, angka, dan tanda hubung");

/** Cermin constraint di migrasi 0003. Dipakai form admin dan server action. */
export const productInputSchema = z
  .object({
    slug,
    brandId: z.uuid(),
    categoryId: z.uuid(),
    name: z.string().trim().min(1).max(120),
    color: z.string().trim().max(60).nullable().default(null),
    description: z.string().trim().max(2000).nullable().default(null),
    storePrice: rupiah,
    storeSalePrice: rupiah.nullable().default(null),
    fee: rupiah.default(0),
    sellingPrice: rupiah,
    ecommercePrice: rupiah.nullable().default(null),
    ecommerceUrl: z.url().max(500).nullable().default(null),
    promoPrice: rupiah.nullable().default(null),
    promoStartsAt: z.iso.datetime({ offset: true }).nullable().default(null),
    promoEndsAt: z.iso.datetime({ offset: true }).nullable().default(null),
    status: z.enum(PRODUCT_STATUSES).default("draft"),
    publishedAt: z.iso.datetime({ offset: true }).nullable().default(null),
    badges: z.array(z.enum(BADGES)).max(5).default([]),
    isFeatured: z.boolean().default(false),
    sourceUrl: z.url().max(500).nullable().default(null),
    adminNote: z.string().trim().max(2000).nullable().default(null),
    /** `updated_at` yang dilihat admin; dasar penguncian optimis. */
    expectedUpdatedAt: z.iso.datetime({ offset: true }).optional(),
  })
  .superRefine((p, ctx) => {
    if (p.storeSalePrice !== null && p.storeSalePrice > p.storePrice) {
      ctx.addIssue({
        code: "custom",
        path: ["storeSalePrice"],
        message: "Harga diskon toko tidak boleh melebihi harga toko",
      });
    }
    if (p.promoPrice !== null) {
      if (!p.promoStartsAt || !p.promoEndsAt) {
        ctx.addIssue({
          code: "custom",
          path: ["promoStartsAt"],
          message: "Harga promo butuh tanggal mulai dan selesai",
        });
      } else if (new Date(p.promoEndsAt) <= new Date(p.promoStartsAt)) {
        ctx.addIssue({
          code: "custom",
          path: ["promoEndsAt"],
          message: "Promo harus berakhir setelah mulai",
        });
      }
      if (p.promoPrice >= p.sellingPrice) {
        ctx.addIssue({
          code: "custom",
          path: ["promoPrice"],
          message: "Harga promo harus di bawah harga jual",
        });
      }
    }
  });

export type ProductInput = z.infer<typeof productInputSchema>;

export const variantInputSchema = z.object({
  sizeLabel: z.string().trim().min(1).max(20),
  state: z.enum(STOCK_STATES).default("in_stock"),
  sortOrder: z.number().int().default(0),
});
export type VariantInput = z.infer<typeof variantInputSchema>;

export const ringSchema = z.object({
  x: z.number().int().min(0).max(1000),
  y: z.number().int().min(0).max(1000),
  w: z.number().int().min(1).max(1000),
  h: z.number().int().min(1).max(1000),
});
