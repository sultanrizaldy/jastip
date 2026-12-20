import { z } from "zod";
import { createPublicClient } from "../supabase/public";
import { fixtureSettings, fixturesEnabled } from "../fixtures";
import { TAGS, cached } from "./cache";

const storeSchema = z.object({
  name: z.string(),
  address: z.string().nullable().default(null),
  maps_url: z.string().nullable().default(null),
  hours: z.string().nullable().default(null),
});
const whatsappSchema = z.object({
  number: z.string().regex(/^62\d{8,13}$/),
  channel_url: z.string().nullable().default(null),
  greeting: z.string().default("Halo Jastip Premium, aku mau titip barang:"),
});
const socialSchema = z.object({
  instagram: z.string().nullable().default(null),
  tiktok: z.string().nullable().default(null),
  /** True selama handle masih contoh; UI memberi label "contoh". */
  is_placeholder: z.boolean().default(false),
});
const trustSchema = z.array(z.object({ title: z.string(), subtitle: z.string() }));
const cartSchema = z.object({
  fee_note: z.string().default(""),
  estimate_disclaimer: z.string().default("Total ini estimasi."),
});

export interface PublicSettings {
  store: z.infer<typeof storeSchema>;
  whatsapp: z.infer<typeof whatsappSchema>;
  social: z.infer<typeof socialSchema>;
  trustPoints: z.infer<typeof trustSchema>;
  cart: z.infer<typeof cartSchema>;
}

async function getPublicSettingsUncached(): Promise<PublicSettings> {
  const { data, error } = await createPublicClient()
    .from("settings")
    .select("key, value")
    .like("key", "public.%");
  if (error) throw error;
  const byKey = new Map((data ?? []).map((r) => [r.key as string, r.value as unknown]));
  const get = (key: string) => byKey.get(`public.${key}`);
  return {
    store: storeSchema.parse(get("store") ?? { name: "Jastip Premium" }),
    whatsapp: whatsappSchema.parse(
      get("whatsapp") ?? { number: process.env.NEXT_PUBLIC_WA_NUMBER },
    ),
    social: socialSchema.parse(get("social") ?? {}),
    trustPoints: trustSchema.parse(get("trust_points") ?? []),
    cart: cartSchema.parse(get("cart") ?? {}),
  };
}

const getPublicSettingsCached = cached(getPublicSettingsUncached, ["public-settings"], {
  tags: [TAGS.settings],
  revalidate: 300,
});
export const getPublicSettings = (): Promise<PublicSettings> =>
  fixturesEnabled() ? Promise.resolve(fixtureSettings) : getPublicSettingsCached();
