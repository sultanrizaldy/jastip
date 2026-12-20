import { z } from "zod";
import { MAX_ITEMS_PER_TITIPAN, MAX_QTY_PER_ITEM } from "../pricing";

export const titipanItemSchema = z.object({
  productId: z.uuid(),
  size: z.string().trim().max(20).nullable().default(null),
  qty: z.number().int().min(1).max(MAX_QTY_PER_ITEM),
});

/** Isi Titipan yang dikirim klien. Hanya identitas dan jumlah; harga selalu dihitung server. */
export const titipanSchema = z.object({
  items: z.array(titipanItemSchema).min(1).max(MAX_ITEMS_PER_TITIPAN),
  note: z.string().trim().max(300).optional(),
  source: z.string().trim().max(60).optional(),
});

export type TitipanItem = z.infer<typeof titipanItemSchema>;
export type TitipanInput = z.infer<typeof titipanSchema>;
