import "server-only";
import { fixturesEnabled } from "@/lib/fixtures";
import { createServerSupabase } from "@/lib/supabase/server";

export interface AdminUtmLink {
  id: string;
  name: string;
  shortCode: string;
  destinationPath: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmContent: string | null;
  clicks7: number;
  clicks30: number;
  createdAt: string;
}

const FIXTURE: AdminUtmLink[] = [
  {
    id: "fx-utm-1",
    name: "Contoh: link bio Instagram",
    shortCode: "igbio",
    destinationPath: "/bio",
    utmSource: "instagram",
    utmMedium: "bio",
    utmCampaign: "evergreen",
    utmContent: null,
    clicks7: 0,
    clicks30: 0,
    createdAt: "2026-12-01T00:00:00.000Z",
  },
];

/** Klik dihitung dari event `page_view` yang ditandai `via: go`, dicocokkan lewat UTM-nya. */
export async function listAdminUtmLinks(): Promise<AdminUtmLink[]> {
  if (fixturesEnabled()) return FIXTURE;
  const db = await createServerSupabase();
  const { data, error } = await db
    .from("utm_links")
    .select(
      "id,name,short_code,destination_path,utm_source,utm_medium,utm_campaign,utm_content,created_at",
    )
    .order("created_at", { ascending: false });
  if (error) throw error;
  const links = data ?? [];
  if (links.length === 0) return [];

  const since30 = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const since7 = Date.now() - 7 * 86_400_000;
  const ev = await db
    .from("events")
    .select("occurred_at,source,medium,campaign,content")
    .eq("type", "page_view")
    .eq("meta->>via", "go")
    .gte("occurred_at", since30)
    .in("campaign", [...new Set(links.map((l) => l.utm_campaign))])
    .limit(20000);
  if (ev.error) throw ev.error;

  return links.map((l) => {
    const mine = (ev.data ?? []).filter(
      (e) =>
        e.source === l.utm_source &&
        e.medium === l.utm_medium &&
        e.campaign === l.utm_campaign &&
        (e.content ?? null) === (l.utm_content ?? null),
    );
    return {
      id: l.id,
      name: l.name,
      shortCode: l.short_code,
      destinationPath: l.destination_path,
      utmSource: l.utm_source,
      utmMedium: l.utm_medium,
      utmCampaign: l.utm_campaign,
      utmContent: l.utm_content,
      clicks7: mine.filter((e) => Date.parse(e.occurred_at) >= since7).length,
      clicks30: mine.length,
      createdAt: l.created_at,
    };
  });
}
