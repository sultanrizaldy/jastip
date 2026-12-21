import { z } from "zod";
import { isSafeHref } from "@/lib/marketing/schedule";

const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);
const optText = (max: number, label: string) =>
  z.preprocess(blank, z.string().trim().max(max, `${label} maksimal ${max} karakter.`).nullable());

const handle = z.preprocess(
  (v) => (typeof v === "string" ? v.trim().replace(/^@/, "") : v),
  z
    .string()
    .regex(/^[A-Za-z0-9._]{1,30}$/, "Handle hanya huruf, angka, titik, dan garis bawah.")
    .nullable()
    .or(z.literal("").transform(() => null)),
);

/** Pengaturan toko dan sosial (ADMIN 11). Nomor WhatsApp wajib format 62xxxxxxxxxx. */
export const settingsInputSchema = z.object({
  storeName: z.string().trim().min(1, "Nama toko wajib diisi.").max(60),
  address: optText(200, "Alamat"),
  mapsUrl: z.preprocess(
    blank,
    z
      .string()
      .trim()
      .refine(
        (v) => isSafeHref(v) && v.startsWith("https://"),
        "Tautan peta harus diawali https://",
      )
      .nullable(),
  ),
  hours: optText(80, "Jam balas"),
  whatsappNumber: z
    .string()
    .trim()
    .regex(/^62\d{8,13}$/, "Nomor WhatsApp diawali 62 tanpa + atau spasi, mis. 6281234567890."),
  channelUrl: z.preprocess(
    blank,
    z
      .string()
      .trim()
      .refine(
        (v) => isSafeHref(v) && v.startsWith("https://"),
        "Tautan channel harus diawali https://",
      )
      .nullable(),
  ),
  greeting: z.string().trim().min(1, "Sapaan wajib diisi.").max(160),
  instagram: handle,
  tiktok: handle,
  isPlaceholder: z.boolean(),
});
export type SettingsInput = z.infer<typeof settingsInputSchema>;

export const FAQ_GROUP_IDS = ["order", "payment", "shipping", "general"] as const;
export const faqInputSchema = z.object({
  question: z.string().trim().min(1, "Pertanyaan wajib diisi.").max(160),
  answer: z.string().trim().min(1, "Jawaban wajib diisi.").max(2000),
  group: z.enum(FAQ_GROUP_IDS, { message: "Pilih kelompok." }),
  sortOrder: z.coerce.number().int().min(0).max(9999),
  isActive: z.boolean(),
});
export type FaqInput = z.infer<typeof faqInputSchema>;

/** Halaman hukum tidak boleh tayang sebelum owner menyatakan sudah ditinjau. */
export const LEGAL_SLUGS = ["privasi", "syarat"] as const;
export const isLegalSlug = (slug: string) => (LEGAL_SLUGS as readonly string[]).includes(slug);

/** Slug yang sudah dipakai rute lain tidak boleh jadi halaman statis. */
export const RESERVED_SLUGS = [
  "admin",
  "api",
  "bio",
  "brand",
  "faq",
  "go",
  "katalog",
  "koleksi",
  "produk",
  "tersimpan",
  "dev",
] as const;

export const pageInputSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slug hanya huruf kecil, angka, dan tanda hubung.")
      .max(60)
      .refine(
        (v) => !(RESERVED_SLUGS as readonly string[]).includes(v),
        "Slug ini dipakai halaman lain.",
      ),
    title: z.string().trim().min(1, "Judul wajib diisi.").max(80),
    bodyMd: z.string().max(20000, "Isi maksimal 20.000 karakter."),
    isPublished: z.boolean(),
    seoTitle: optText(70, "Judul SEO"),
    seoDescription: optText(160, "Deskripsi SEO"),
    legalReviewed: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.isPublished && isLegalSlug(v.slug) && !v.legalReviewed)
      ctx.addIssue({
        code: "custom",
        path: ["legalReviewed"],
        message: "Halaman hukum baru bisa tayang setelah owner mencentang Sudah ditinjau.",
      });
    if (v.isPublished && !v.bodyMd.trim())
      ctx.addIssue({ code: "custom", path: ["bodyMd"], message: "Isi halaman masih kosong." });
  });
export type PageInput = z.infer<typeof pageInputSchema>;
