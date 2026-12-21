import { z } from "zod";
import { isSafeHref } from "@/lib/marketing/schedule";

/**
 * Definisi kolom editor marketing (ADMIN 8). Satu sumber untuk form dan validasi server:
 * batas panjang meniru constraint di migrasi 0102 supaya galat tertangkap sebelum sampai database.
 */
export const MODULE_KINDS = ["announcement", "hero", "banner", "highlight", "bio"] as const;
export type ModuleKind = (typeof MODULE_KINDS)[number];
export const isModuleKind = (v: string): v is ModuleKind =>
  (MODULE_KINDS as readonly string[]).includes(v);

export const MODULE_TABLES: Record<ModuleKind, string> = {
  announcement: "announcements",
  hero: "hero_slides",
  banner: "promo_banners",
  highlight: "highlights",
  bio: "bio_links",
};

/** Batas tayang bersamaan (docs/MARKETING.md bagian 3). Bio dihitung per placement di sisi publik. */
export const MODULE_LIMITS: Record<ModuleKind, number> = {
  announcement: 3,
  hero: 5,
  banner: 3,
  highlight: 12,
  bio: 6,
};

export const MODULE_LABELS: Record<ModuleKind, { plural: string; singular: string; hint: string }> =
  {
    announcement: {
      plural: "Announcement",
      singular: "announcement",
      hint: "Bar tipis di paling atas. Maksimal 3 tayang bersamaan.",
    },
    hero: {
      plural: "Hero",
      singular: "slide hero",
      hint: "Slide besar di beranda. Maksimal 5 tayang bersamaan.",
    },
    banner: {
      plural: "Banner",
      singular: "banner",
      hint: "Banner promo di beranda, tiga slot. Maksimal 3 tayang bersamaan.",
    },
    highlight: {
      plural: "Highlight",
      singular: "highlight",
      hint: "Lingkaran sorotan di bawah hero. Maksimal 12 tayang bersamaan.",
    },
    bio: {
      plural: "Tombol /bio",
      singular: "tombol /bio",
      hint: "Tombol di halaman /bio untuk link di Instagram dan TikTok. Maksimal 6.",
    },
  };

type Base = { key: string; label: string; help?: string; required?: boolean };
export type Field =
  | (Base & { type: "text"; max: number })
  | (Base & { type: "textarea"; max: number })
  | (Base & { type: "href" })
  | (Base & { type: "select"; options: { value: string; label: string }[] })
  | (Base & { type: "checkbox" })
  | (Base & { type: "datetime" })
  | (Base & { type: "image" })
  | (Base & { type: "product" });

const BG = [
  { value: "blush", label: "Blush" },
  { value: "lav", label: "Lavender" },
  { value: "butter", label: "Butter" },
  { value: "ink", label: "Ink" },
  { value: "rasp", label: "Raspberry" },
];

const href = (label: string, help?: string): Field => ({ key: "", type: "href", label, help });

function f(key: string, field: Field): Field {
  return { ...field, key } as Field;
}

export const MODULE_FIELDS: Record<ModuleKind, Field[]> = {
  announcement: [
    f("text", { key: "", type: "text", label: "Teks", max: 90, required: true }),
    f("style", {
      key: "",
      type: "select",
      label: "Warna",
      options: [
        { value: "ink", label: "Ink" },
        { value: "rasp", label: "Raspberry" },
        { value: "butter", label: "Butter" },
        { value: "blush", label: "Blush" },
      ],
      required: true,
    }),
    f("linkLabel", { key: "", type: "text", label: "Teks tautan", max: 20 }),
    f("linkHref", href("Tujuan tautan", "Diawali / atau https://. Wajib bersama teks tautan.")),
    f("countdownTo", { key: "", type: "datetime", label: "Hitung mundur sampai" }),
    f("dismissible", { key: "", type: "checkbox", label: "Pembeli boleh menutupnya" }),
    f("placement", {
      key: "",
      type: "select",
      label: "Tampil di",
      options: [
        { value: "site", label: "Seluruh situs" },
        { value: "bio", label: "Halaman /bio" },
      ],
      required: true,
    }),
  ],
  hero: [
    f("template", {
      key: "",
      type: "select",
      label: "Template",
      options: [
        { value: "collage", label: "Collage" },
        { value: "spotlight", label: "Spotlight satu produk" },
        { value: "text", label: "Teks saja" },
      ],
      required: true,
    }),
    f("eyebrow", { key: "", type: "text", label: "Eyebrow", max: 24 }),
    f("headline", { key: "", type: "text", label: "Judul", max: 40, required: true }),
    f("accentWord", {
      key: "",
      type: "text",
      label: "Kata miring",
      max: 40,
      help: "Harus bagian dari judul.",
    }),
    f("body", { key: "", type: "textarea", label: "Deskripsi", max: 140 }),
    f("ctaLabel", { key: "", type: "text", label: "Teks tombol", max: 22 }),
    f("ctaHref", href("Tujuan tombol")),
    f("tabLabel", { key: "", type: "text", label: "Label tab", max: 12, required: true }),
    f("bg", { key: "", type: "select", label: "Latar", options: BG, required: true }),
    f("productId", { key: "", type: "product", label: "Produk (untuk Spotlight)" }),
    f("image1", { key: "", type: "image", label: "Foto 1" }),
    f("image2", { key: "", type: "image", label: "Foto 2" }),
    f("image3", { key: "", type: "image", label: "Foto 3" }),
    f("handNote", { key: "", type: "text", label: "Catatan tangan", max: 40 }),
    f("stickerText", { key: "", type: "text", label: "Stiker kecil", max: 18 }),
    f("stickerBig", { key: "", type: "text", label: "Stiker angka besar", max: 4 }),
  ],
  banner: [
    f("kind", {
      key: "",
      type: "select",
      label: "Jenis",
      options: [
        { value: "countdown", label: "Hitung mundur" },
        { value: "free_fee", label: "Gratis fee" },
        { value: "channel", label: "Channel WhatsApp" },
        { value: "custom", label: "Bebas" },
      ],
      required: true,
    }),
    f("title", { key: "", type: "text", label: "Judul", max: 48, required: true }),
    f("accentWord", { key: "", type: "text", label: "Kata miring", max: 48 }),
    f("body", { key: "", type: "textarea", label: "Deskripsi", max: 140 }),
    f("ctaLabel", { key: "", type: "text", label: "Teks tombol", max: 22 }),
    f("ctaHref", href("Tujuan tombol")),
    f("bg", { key: "", type: "select", label: "Latar", options: BG, required: true }),
    f("imagePath", { key: "", type: "image", label: "Foto" }),
    f("slot", {
      key: "",
      type: "select",
      label: "Slot",
      options: [
        { value: "1", label: "Slot 1" },
        { value: "2", label: "Slot 2" },
        { value: "3", label: "Slot 3" },
      ],
      required: true,
    }),
  ],
  highlight: [
    f("label", { key: "", type: "text", label: "Label", max: 14, required: true }),
    f("imagePath", { key: "", type: "image", label: "Foto", required: true }),
    f("href", { ...href("Tujuan"), required: true }),
    f("badgeText", { key: "", type: "text", label: "Teks badge", max: 8 }),
  ],
  bio: [
    f("title", { key: "", type: "text", label: "Judul", max: 28, required: true }),
    f("subtitle", { key: "", type: "text", label: "Subjudul", max: 36 }),
    f("href", { ...href("Tujuan"), required: true }),
    f("icon", {
      key: "",
      type: "select",
      label: "Ikon",
      options: [
        { value: "", label: "Tanpa ikon" },
        { value: "whatsapp", label: "WhatsApp" },
        { value: "instagram", label: "Instagram" },
        { value: "tiktok", label: "TikTok" },
      ],
    }),
    f("style", {
      key: "",
      type: "select",
      label: "Gaya",
      options: [
        { value: "blush", label: "Blush" },
        { value: "rasp", label: "Raspberry" },
        { value: "ink", label: "Ink" },
        { value: "white", label: "Putih" },
      ],
      required: true,
    }),
    f("imagePath", { key: "", type: "image", label: "Foto" }),
  ],
};

const SCHEDULE: Field[] = [
  f("isActive", { key: "", type: "checkbox", label: "Aktif" }),
  f("startsAt", { key: "", type: "datetime", label: "Mulai tayang" }),
  f("endsAt", { key: "", type: "datetime", label: "Selesai tayang" }),
];
export const SCHEDULE_FIELDS = SCHEDULE;

function zodFor(field: Field): z.ZodType {
  const empty = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);
  switch (field.type) {
    case "text":
    case "textarea": {
      const s = z.string().trim().max(field.max, `${field.label} maksimal ${field.max} karakter.`);
      return field.required
        ? s.min(1, `${field.label} wajib diisi.`)
        : z.preprocess(empty, s.nullable());
    }
    case "href": {
      const s = z
        .string()
        .trim()
        .refine(isSafeHref, `${field.label} harus diawali / atau https://`);
      return field.required ? s : z.preprocess(empty, s.nullable());
    }
    case "select": {
      const values = field.options.map((o) => o.value) as [string, ...string[]];
      return field.required
        ? z.enum(values, { message: `Pilih ${field.label.toLowerCase()}.` })
        : z.preprocess(empty, z.enum(values.filter(Boolean) as [string, ...string[]]).nullable());
    }
    case "checkbox":
      return z.boolean();
    case "datetime":
      return z.preprocess(
        empty,
        z
          .string()
          .refine((v) => !Number.isNaN(Date.parse(v)), `${field.label} tidak valid.`)
          .nullable(),
      );
    case "image":
      return field.required
        ? z.string().trim().min(1, `${field.label} wajib diisi.`)
        : z.preprocess(empty, z.string().trim().max(300).nullable());
    case "product":
      return z.preprocess(empty, z.uuid("Produk tidak valid.").nullable());
  }
}

export function moduleSchema(kind: ModuleKind) {
  const shape: Record<string, z.ZodType> = {};
  for (const field of [...MODULE_FIELDS[kind], ...SCHEDULE]) shape[field.key] = zodFor(field);
  return z.object(shape).superRefine((v, ctx) => {
    const d = v as Record<string, unknown>;
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });
    if (d.startsAt && d.endsAt && Date.parse(String(d.endsAt)) <= Date.parse(String(d.startsAt)))
      issue("endsAt", "Selesai tayang harus setelah mulai tayang.");
    if (kind === "announcement" && Boolean(d.linkLabel) !== Boolean(d.linkHref))
      issue("linkLabel", "Teks tautan dan tujuan harus diisi bersamaan.");
    if ((kind === "hero" || kind === "banner") && Boolean(d.ctaLabel) !== Boolean(d.ctaHref))
      issue("ctaLabel", "Teks tombol dan tujuan harus diisi bersamaan.");
    if (kind === "hero") {
      if (d.accentWord && !String(d.headline ?? "").includes(String(d.accentWord)))
        issue("accentWord", "Kata miring harus bagian dari judul.");
      if (d.template === "spotlight" && !d.productId)
        issue("productId", "Template Spotlight butuh satu produk.");
    }
  });
}

/** camelCase ke snake_case untuk nama kolom. */
export const snake = (k: string) => k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

/** Waktu lokal Jakarta (UTC+7, tanpa DST) untuk input datetime-local. */
export const toLocalInput = (iso: string | null): string => {
  if (!iso) return "";
  const d = new Date(Date.parse(iso) + 7 * 3_600_000);
  return d.toISOString().slice(0, 16);
};
export const fromLocalInput = (v: string): string | null =>
  v ? new Date(`${v}:00+07:00`).toISOString() : null;
