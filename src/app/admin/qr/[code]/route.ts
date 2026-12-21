import QRCode from "qrcode";
import { getAdminSession } from "@/lib/admin/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** QR untuk `/go/{kode}`: `?format=svg` atau `png` (bawaan). Hanya untuk admin yang masuk. */
export async function GET(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const session = await getAdminSession();
  if (!session || session.role === "cashier") return new Response(null, { status: 404 });
  const { code } = await ctx.params;
  if (!/^[a-z0-9]{3,24}$/.test(code)) return new Response(null, { status: 400 });

  const url = new URL(req.url);
  const target = `${url.origin}/go/${code}`;
  const opts = { errorCorrectionLevel: "M" as const, margin: 2, width: 1024 };
  const headers = { "Cache-Control": "private, no-store" };
  if (url.searchParams.get("format") === "svg") {
    const svg = await QRCode.toString(target, { ...opts, type: "svg" });
    return new Response(svg, {
      headers: {
        ...headers,
        "Content-Type": "image/svg+xml",
        "Content-Disposition": `attachment; filename="qr-${code}.svg"`,
      },
    });
  }
  const png = await QRCode.toBuffer(target, { ...opts, type: "png" });
  return new Response(new Uint8Array(png), {
    headers: {
      ...headers,
      "Content-Type": "image/png",
      "Content-Disposition": `attachment; filename="qr-${code}.png"`,
    },
  });
}
