import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

/** Menukar kode magic link dengan sesi, lalu masuk ke /admin. Kode tidak valid kembali ke layar masuk. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const fail = NextResponse.redirect(new URL("/admin/masuk?error=1", request.url));
  if (!code) return fail;
  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return fail;
  return NextResponse.redirect(new URL("/admin", request.url));
}
