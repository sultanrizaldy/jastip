import "server-only";
import { createAdminClient } from "../supabase/admin";
import { fixturesEnabled } from "../fixtures";
import {
  cleanMeta,
  dayWib,
  deriveSource,
  deviceFromUa,
  referrerHost,
  sanitizePath,
  sessionHash,
  type EventInput,
  type EventType,
} from "./event";

export interface RequestFacts {
  ip: string;
  ua: string;
  referer: string | null;
}

export function requestFacts(headers: Headers): RequestFacts {
  const fwd = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return {
    ip: fwd || headers.get("x-real-ip") || "0.0.0.0",
    ua: headers.get("user-agent") ?? "",
    referer: headers.get("referer"),
  };
}

function salt(): string {
  const s = process.env.EVENT_SALT;
  if (s) return s;
  if (process.env.VERCEL_ENV === "production") throw new Error("EVENT_SALT belum diatur");
  return "dev-only-salt";
}

/** Mencatat satu event. Kegagalan tidak boleh mengganggu pengguna, jadi galat hanya mengembalikan false. */
export async function recordEvent(
  input: Omit<EventInput, "type"> & { type: EventType },
  facts: RequestFacts,
): Promise<boolean> {
  const path = sanitizePath(input.path);
  if (!path) return false;
  if (fixturesEnabled()) return true; // mode contoh: tidak ada basis data
  try {
    const host = referrerHost(facts.referer);
    const { error } = await createAdminClient()
      .from("events")
      .insert({
        type: input.type,
        product_id: input.productId ?? null,
        session_hash: sessionHash(facts.ip, facts.ua, dayWib(), salt()),
        source: input.source ?? deriveSource(host),
        medium: input.medium ?? null,
        campaign: input.campaign ?? null,
        content: input.content ?? null,
        path,
        referrer_host: host,
        device: deviceFromUa(facts.ua),
        meta: cleanMeta(input.meta),
      });
    return !error;
  } catch {
    return false;
  }
}
