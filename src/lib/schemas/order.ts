import { z } from "zod";
import { FULFILLMENTS } from "../orders/status";
import { normalizeWaNumber } from "../whatsapp";
import { titipanItemSchema } from "./titipan";
import { MAX_ITEMS_PER_TITIPAN } from "../pricing";

export const CURRENT_PRIVACY_VERSION = "v1";

export const addressSchema = z.object({
  recipient: z.string().trim().min(1, "Nama penerima wajib diisi.").max(80),
  street: z.string().trim().min(5, "Alamat terlalu pendek.").max(240),
  city: z.string().trim().min(2, "Kota wajib diisi.").max(60),
  postalCode: z
    .string()
    .trim()
    .regex(/^\d{5}$/, "Kode pos 5 angka."),
  courierNote: z.string().trim().max(120).optional(),
});
export type Address = z.infer<typeof addressSchema>;

export const whatsappField = z
  .string()
  .trim()
  .min(1, "Nomor WhatsApp wajib diisi.")
  .transform((v, ctx) => {
    const n = normalizeWaNumber(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: "Nomor belum lengkap. Contoh: 0812 3456 7890" });
      return z.NEVER;
    }
    return n;
  });

/** Input pembuatan pesanan (ORDERS 2). Harga tidak ada di sini: server menghitung ulang semuanya. */
export const createOrderSchema = z
  .object({
    name: z.string().trim().min(1, "Nama wajib diisi.").max(80),
    whatsapp: whatsappField,
    fulfillment: z.enum(FULFILLMENTS).default("pickup"),
    address: addressSchema.optional(),
    note: z.string().trim().max(300, "Catatan maksimal 300 karakter.").optional(),
    promoCode: z.string().trim().max(24).optional(),
    consentPrivacy: z.literal(true, { error: "Centang persetujuan untuk melanjutkan." }),
    marketingOptIn: z.boolean().default(false),
    items: z.array(titipanItemSchema).min(1).max(MAX_ITEMS_PER_TITIPAN),
    source: z.string().trim().max(80).optional(),
    medium: z.string().trim().max(80).optional(),
    campaign: z.string().trim().max(80).optional(),
    idempotencyKey: z.string().trim().min(8).max(64),
    /** Honeypot: harus kosong. Bot yang mengisi semua kolom akan ditolak diam-diam. */
    website: z.string().max(0).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.fulfillment !== "pickup" && !v.address)
      ctx.addIssue({
        code: "custom",
        path: ["address"],
        message: "Alamat wajib diisi untuk kurir dan instan.",
      });
  });

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
