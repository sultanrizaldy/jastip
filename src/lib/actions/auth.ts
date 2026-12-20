"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { publicEnv } from "@/lib/env";
import { fixturesEnabled } from "@/lib/fixtures";
import { createServerSupabase } from "@/lib/supabase/server";

const emailSchema = z.object({ email: z.string().trim().toLowerCase().pipe(z.email()) });

export interface MagicLinkState {
  status: "idle" | "sent" | "invalid" | "error";
}

/**
 * Mengirim magic link. Jawabannya sama untuk email terdaftar maupun tidak, supaya daftar admin
 * tidak bisa ditebak. `shouldCreateUser: false` mencegah pendaftaran sendiri.
 */
export async function sendMagicLink(
  _prev: MagicLinkState,
  form: FormData,
): Promise<MagicLinkState> {
  const parsed = emailSchema.safeParse({ email: form.get("email") });
  if (!parsed.success) return { status: "invalid" };
  if (fixturesEnabled()) return { status: "sent" };
  try {
    const supabase = await createServerSupabase();
    await supabase.auth.signInWithOtp({
      email: parsed.data.email,
      options: {
        shouldCreateUser: false,
        emailRedirectTo: `${publicEnv().NEXT_PUBLIC_SITE_URL}/admin/auth/callback`,
      },
    });
  } catch {
    return { status: "error" };
  }
  return { status: "sent" };
}

export async function signOut(): Promise<void> {
  if (!fixturesEnabled()) {
    const supabase = await createServerSupabase();
    await supabase.auth.signOut();
  }
  redirect("/admin/masuk");
}
