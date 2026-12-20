import { eventInputSchema, isBot, RateLimiter } from "@/lib/analytics/event";
import { recordEvent, requestFacts } from "@/lib/analytics/record";

export const runtime = "nodejs";

const limiter = new RateLimiter(120, 60_000);
const MAX_BYTES = 1024;

/** Menerima event anonim dari klien (navigator.sendBeacon). Selalu 204 untuk yang sah; tidak membocorkan alasan penolakan. */
export async function POST(req: Request) {
  const facts = requestFacts(req.headers);
  if (isBot(facts.ua)) return new Response(null, { status: 204 });
  if (!limiter.allow(`${facts.ip}|${facts.ua}`)) return new Response(null, { status: 429 });

  const text = await req.text();
  if (text.length > MAX_BYTES) return new Response(null, { status: 413 });
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  const parsed = eventInputSchema.safeParse(json);
  if (!parsed.success) return new Response(null, { status: 400 });
  await recordEvent(parsed.data, facts);
  return new Response(null, { status: 204 });
}
