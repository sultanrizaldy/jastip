import { NextResponse, type NextRequest } from "next/server";

/**
 * Lapis pertama untuk /admin: tanpa cookie sesi Supabase diarahkan ke layar masuk, dan semua halaman admin
 * ditandai noindex. Keputusan akses sebenarnya tetap di `requireAdmin()` dan RLS.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const open = pathname === "/admin/masuk" || pathname.startsWith("/admin/auth/");
  const hasSession = request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));
  const fixtures = process.env.JASTIP_FIXTURES === "1" && process.env.VERCEL_ENV !== "production";
  if (!open && !hasSession && !fixtures) {
    return NextResponse.redirect(new URL("/admin/masuk", request.url));
  }
  const res = NextResponse.next();
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

export const config = { matcher: ["/admin/:path*"] };
