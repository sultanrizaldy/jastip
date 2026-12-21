import { z } from "zod";

const iso = z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Tanggal tidak valid.");

export const batchInputSchema = z
  .object({
    name: z.string().trim().min(1, "Nama batch wajib diisi.").max(60, "Nama maksimal 60 huruf."),
    status: z.enum(["planned", "open", "closed", "done"]),
    opensAt: iso,
    closesAt: iso,
    visitDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal belanja tidak valid.")
      .nullable()
      .default(null),
    note: z.string().trim().max(280, "Catatan maksimal 280 huruf.").nullable().default(null),
  })
  .refine((v) => Date.parse(v.closesAt) > Date.parse(v.opensAt), {
    message: "Waktu tutup harus setelah waktu buka.",
    path: ["closesAt"],
  });
export type BatchInput = z.infer<typeof batchInputSchema>;

export const promoCodeInputSchema = z
  .object({
    code: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase())
      .pipe(
        z
          .string()
          .regex(/^[A-Z0-9_-]{3,24}$/, "Kode 3 sampai 24 karakter: huruf, angka, _ atau -."),
      ),
    kind: z.enum(["price_amount_off", "price_percent_off", "fee_waiver"]),
    value: z.number().int().min(0, "Nilai tidak boleh negatif.").max(100_000_000),
    minSubtotal: z.number().int().min(0).max(1_000_000_000).nullable().default(null),
    maxUses: z
      .number()
      .int()
      .min(1, "Batas pakai minimal 1.")
      .max(1_000_000)
      .nullable()
      .default(null),
    perCustomerLimit: z.number().int().min(1).max(1000).nullable().default(null),
    startsAt: iso.nullable().default(null),
    endsAt: iso.nullable().default(null),
    isActive: z.boolean().default(true),
  })
  .refine((v) => v.kind === "fee_waiver" || v.value > 0, {
    message: "Isi nilai potongannya.",
    path: ["value"],
  })
  .refine((v) => v.kind !== "price_percent_off" || v.value <= 100, {
    message: "Persen maksimal 100.",
    path: ["value"],
  })
  .refine((v) => !v.startsAt || !v.endsAt || Date.parse(v.endsAt) > Date.parse(v.startsAt), {
    message: "Tanggal berakhir harus setelah tanggal mulai.",
    path: ["endsAt"],
  });
export type PromoCodeInput = z.infer<typeof promoCodeInputSchema>;

const bankLine = z.object({
  bank: z.string().trim().min(1, "Isi nama bank.").max(40, "Nama bank maksimal 40 huruf."),
  number: z
    .string()
    .trim()
    .min(4, "Nomor rekening terlalu pendek.")
    .max(40, "Nomor rekening maksimal 40 karakter.")
    .regex(/^[0-9 -]+$/, "Nomor rekening hanya angka, spasi, atau strip."),
  holder: z.string().trim().min(1, "Isi nama pemilik rekening.").max(80),
});

export const paymentSettingsSchema = z.object({
  banks: z.array(bankLine).max(4, "Maksimal 4 rekening."),
  deadlineHours: z.number().int().min(1, "Minimal 1 jam.").max(168, "Maksimal 168 jam (7 hari)."),
  note: z.string().trim().max(280, "Catatan maksimal 280 huruf.").nullable().default(null),
});
export type PaymentSettingsInput = z.infer<typeof paymentSettingsSchema>;
