import { z } from "zod";
import { ITEM_STATES, ORDER_STATUSES } from "../orders/status";
import { isTemplateKey } from "../orders/templates";

const rupiah = z.number().int().min(1, "Isi jumlahnya.").max(500_000_000, "Jumlah terlalu besar.");

export const moveOrderSchema = z.object({
  to: z.enum(ORDER_STATUSES),
  reason: z.string().trim().max(300, "Alasan maksimal 300 huruf.").optional(),
});

export const itemStateSchema = z
  .object({
    state: z.enum(ITEM_STATES),
    confirmedUnitPrice: z.number().int().min(1).max(500_000_000).nullable().default(null),
  })
  .refine((v) => v.state !== "price_changed" || v.confirmedUnitPrice !== null, {
    message: "Isi harga barunya.",
    path: ["confirmedUnitPrice"],
  });

export const recordPaymentSchema = z.object({
  kind: z.enum(["payment", "refund", "credit"]),
  method: z.enum(["bank_transfer", "qris", "cash", "other"]),
  amount: rupiah,
  note: z.string().trim().max(500, "Catatan maksimal 500 huruf.").optional(),
});

export const reviewPaymentSchema = z
  .object({
    decision: z.enum(["verify", "reject"]),
    reason: z.string().trim().max(300, "Alasan maksimal 300 huruf.").optional(),
  })
  .refine((v) => v.decision === "verify" || Boolean(v.reason), {
    message: "Tulis alasan penolakan.",
    path: ["reason"],
  });

export const adminNoteSchema = z.object({
  note: z.string().trim().max(2000, "Catatan maksimal 2000 huruf."),
});

export const logMessageSchema = z.object({
  template: z.string().refine(isTemplateKey, "Templat tidak dikenal."),
  body: z.string().trim().min(1, "Pesan kosong.").max(2000, "Pesan terlalu panjang."),
});
