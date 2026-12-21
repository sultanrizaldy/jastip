import { z } from "zod";

/** Promosi potongan harga (ADMIN 8). Promo fee (gratis fee, potongan fee) menyusul bersama Titipan di F3. */
export const PRICE_PROMO_KINDS = ["price_percent_off", "price_amount_off"] as const;
export const PROMO_SCOPES = ["all", "brand", "category", "collection", "product"] as const;

const dateOrNull = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? null : v),
  z.iso.datetime({ offset: true }).nullable(),
);

export const promotionInputSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Nama promosi wajib diisi.")
      .max(80, "Nama maksimal 80 karakter."),
    kind: z.enum(PRICE_PROMO_KINDS),
    value: z.coerce.number("Isi angka potongan.").int("Potongan harus bilangan bulat."),
    scope: z.enum(PROMO_SCOPES),
    scopeIds: z.array(z.uuid()).max(100, "Maksimal 100 item per promosi."),
    priority: z.coerce.number().int().min(1, "Prioritas minimal 1.").max(1000).default(100),
    stackable: z.boolean().default(false),
    isActive: z.boolean().default(false),
    startsAt: dateOrNull.default(null),
    endsAt: dateOrNull.default(null),
  })
  .superRefine((v, ctx) => {
    if (v.kind === "price_percent_off" && (v.value < 1 || v.value > 90))
      ctx.addIssue({ code: "custom", path: ["value"], message: "Persen potongan 1 sampai 90." });
    if (v.kind === "price_amount_off" && v.value < 1000)
      ctx.addIssue({
        code: "custom",
        path: ["value"],
        message: "Potongan nominal minimal Rp1.000.",
      });
    if (v.scope !== "all" && v.scopeIds.length === 0)
      ctx.addIssue({ code: "custom", path: ["scopeIds"], message: "Pilih minimal satu item." });
    if (v.startsAt && v.endsAt && Date.parse(v.endsAt) <= Date.parse(v.startsAt))
      ctx.addIssue({ code: "custom", path: ["endsAt"], message: "Berakhir harus setelah mulai." });
  });
export type PromotionInput = z.infer<typeof promotionInputSchema>;
