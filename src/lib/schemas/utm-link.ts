import { z } from "zod";

const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);
const slug = (re: RegExp, label: string) =>
  z.string().trim().toLowerCase().regex(re, `${label}: huruf kecil, angka, dan tanda hubung saja.`);

export const SOURCES = ["instagram", "tiktok", "whatsapp", "other"] as const;
export const MEDIUMS = ["bio", "story", "reel", "video", "post", "broadcast", "ads"] as const;

/** Tujuan hanya halaman di dalam situs (diawali satu "/"), tidak pernah situs lain. */
export const destinationSchema = z
  .string()
  .trim()
  .regex(/^\/(?!\/)[^\s?#]*$/, "Tujuan harus halaman dalam situs, mis. /katalog.")
  .max(200);

export const utmLinkInputSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi.").max(60, "Nama maksimal 60 karakter."),
  shortCode: z.preprocess(
    blank,
    z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9]{3,24}$/, "Kode 3 sampai 24 huruf kecil atau angka.")
      .nullable(),
  ),
  destinationPath: destinationSchema,
  utmSource: slug(/^[a-z0-9_-]{1,40}$/, "Source"),
  utmMedium: slug(/^[a-z0-9_-]{1,40}$/, "Medium"),
  utmCampaign: slug(/^[a-z0-9-]{1,60}$/, "Campaign"),
  utmContent: z.preprocess(blank, slug(/^[a-z0-9_-]{1,60}$/, "Content").nullable()),
});
export type UtmLinkInput = z.infer<typeof utmLinkInputSchema>;

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"; // tanpa karakter yang mirip (i l o 0 1)
export function randomCode(len = 6, rnd: () => number = Math.random): string {
  let out = "";
  for (let i = 0; i < len; i++) out += ALPHABET[Math.floor(rnd() * ALPHABET.length)];
  return out;
}
