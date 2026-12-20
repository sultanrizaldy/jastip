import "server-only";
import { z } from "zod";
import { createAdminClient } from "../supabase/admin";
import { fixturesEnabled } from "../fixtures";
import { sanitizePath } from "../analytics/event";

export interface CampaignLink {
  destinationPath: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmContent: string | null;
}

const CODE = /^[a-z0-9]{3,24}$/;
const row = z.object({
  destination_path: z.string(),
  utm_source: z.string(),
  utm_medium: z.string(),
  utm_campaign: z.string(),
  utm_content: z.string().nullable(),
});

/** Mode contoh punya satu tautan agar alurnya bisa dicoba. */
const FIXTURE: Record<string, CampaignLink> = {
  igbio: {
    destinationPath: "/bio",
    utmSource: "instagram",
    utmMedium: "bio",
    utmCampaign: "evergreen",
    utmContent: null,
  },
};

/** Mencari tautan lewat service role (tabel `utm_links` hanya terbuka untuk admin). */
export async function resolveCampaignLink(code: string): Promise<CampaignLink | null> {
  if (!CODE.test(code)) return null;
  if (fixturesEnabled()) return FIXTURE[code] ?? null;
  const { data, error } = await createAdminClient()
    .from("utm_links")
    .select("destination_path, utm_source, utm_medium, utm_campaign, utm_content")
    .eq("short_code", code)
    .maybeSingle();
  if (error || !data) return null;
  const r = row.parse(data);
  const path = sanitizePath(r.destination_path);
  if (!path) return null;
  return {
    destinationPath: path,
    utmSource: r.utm_source,
    utmMedium: r.utm_medium,
    utmCampaign: r.utm_campaign,
    utmContent: r.utm_content,
  };
}
