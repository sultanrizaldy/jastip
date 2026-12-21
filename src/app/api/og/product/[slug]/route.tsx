import { ImageResponse } from "next/og";
import { getProductBySlug } from "@/lib/queries/products";
import { SHARE_SIZES, ShareCard, loadFonts, loadPhoto, parseShareFormat } from "@/lib/share-card";

export const runtime = "nodejs";
/** Kartu di-cache lama; revalidateTag produk membersihkannya (ARCHITECTURE 7). */
export const revalidate = 86400;

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export async function GET(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  if (!SLUG.test(slug)) return new Response("Not found", { status: 404 });
  const product = await getProductBySlug(slug);
  if (!product || (product.status !== "available" && product.status !== "sold_out")) {
    return new Response("Not found", { status: 404 });
  }

  const format = parseShareFormat(new URL(req.url).searchParams.get("format"));
  const size = SHARE_SIZES[format];
  const cover = product.images[0]?.path ?? product.cover?.path ?? null;
  // Kolom foto: setengah lebar untuk preview, selebar kartu untuk story dan feed.
  const box =
    format === "og"
      ? { width: 630, height: 630 }
      : { width: size.width, height: format === "story" ? 1440 : size.height };
  const [fonts, photo] = await Promise.all([loadFonts(), cover ? loadPhoto(cover, box) : null]);

  return new ImageResponse(<ShareCard format={format} product={product} photo={photo} />, {
    ...size,
    fonts,
    headers: {
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
