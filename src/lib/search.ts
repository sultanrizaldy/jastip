/** Logika pencarian murni: normalisasi kata kunci, kemiripan trigram, dan penyorotan kecocokan. */

export const SEARCH_MIN_CHARS = 2;
export const SEARCH_MAX_CHARS = 60;

/** Huruf kecil, hanya a-z dan 0-9, spasi tunggal. Sama dengan pembersihan di `search_products`. */
export function normalizeQuery(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .slice(0, SEARCH_MAX_CHARS)
    .trim();
}

/** Trigram gaya pg_trgm: tiap kata diberi dua spasi di depan dan satu di belakang. */
export function trigrams(text: string): Set<string> {
  const out = new Set<string>();
  for (const word of normalizeQuery(text).split(" ").filter(Boolean)) {
    const padded = `  ${word} `;
    for (let i = 0; i < padded.length - 2; i += 1) out.add(padded.slice(i, i + 3));
  }
  return out;
}

export function similarity(a: string, b: string): number {
  const ta = trigrams(a);
  const tb = trigrams(b);
  if (ta.size === 0 || tb.size === 0) return 0;
  let shared = 0;
  for (const t of ta) if (tb.has(t)) shared += 1;
  return shared / (ta.size + tb.size - shared);
}

/**
 * Cocok bila setiap kata kunci adalah awalan dari sebuah kata (pencarian awalan, seperti
 * `to_tsquery('a:*')`), atau bila nama cukup mirip (toleran salah ketik, ambang pg_trgm 0,3).
 */
export function matchesQuery(haystack: string, rawQuery: string, name = haystack): boolean {
  const q = normalizeQuery(rawQuery);
  if (!q) return false;
  const words = normalizeQuery(haystack).split(" ");
  const prefix = q.split(" ").every((token) => words.some((w) => w.startsWith(token)));
  return prefix || similarity(name, q) >= 0.3;
}

/** Skor untuk mengurutkan: awalan tepat paling tinggi, lalu kemiripan. */
export function matchScore(haystack: string, rawQuery: string, name = haystack): number {
  const q = normalizeQuery(rawQuery);
  if (!q) return 0;
  const words = normalizeQuery(haystack).split(" ");
  const prefix = q.split(" ").every((token) => words.some((w) => w.startsWith(token)));
  return (prefix ? 1 : 0) + similarity(name, q);
}

/** Memecah teks menjadi [sebelum, cocok, sesudah] untuk dicetak tebal. Tanpa kecocokan awalan, teks utuh. */
export function splitMatch(text: string, rawQuery: string): [string, string, string] {
  const q = rawQuery.trim().toLowerCase();
  if (q) {
    const i = text.toLowerCase().indexOf(q);
    if (i >= 0) return [text.slice(0, i), text.slice(i, i + q.length), text.slice(i + q.length)];
  }
  return [text, "", ""];
}
