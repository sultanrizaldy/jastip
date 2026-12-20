import { NextResponse } from "next/server";
import { recordEvent, requestFacts } from "@/lib/analytics/record";
import { resolveCampaignLink } from "@/lib/queries/campaign-links";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Tautan kampanye pendek `/go/{kode}`: redirect 302 ke tujuan dengan UTM terpasang, lalu mencatat kunjungan. */
export async function GET(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const origin = new URL(req.url).origin;
  const link = await resolveCampaignLink(code);
  if (!link) return NextResponse.redirect(new URL("/", origin), 302);

  const target = new URL(link.destinationPath, origin);
  target.searchParams.set("utm_source", link.utmSource);
  target.searchParams.set("utm_medium", link.utmMedium);
  target.searchParams.set("utm_campaign", link.utmCampaign);
  if (link.utmContent) target.searchParams.set("utm_content", link.utmContent);

  const facts = requestFacts(req.headers);
  void recordEvent(
    {
      type: "page_view",
      path: link.destinationPath,
      source: link.utmSource,
      medium: link.utmMedium,
      campaign: link.utmCampaign,
      content: link.utmContent ?? undefined,
      meta: { via: "go" },
    },
    facts,
  );
  return NextResponse.redirect(target, 302);
}
