import { formatRupiahCompact } from "./format";

/** Batas aman panjang tautan wa.me. Lebih dari ini WhatsApp bisa menolak membuka. */
export const WA_URL_MAX_CHARS = 2000;

export interface WaLine {
  brand: string;
  name: string;
  color?: string | null;
  size?: string | null;
  qty: number;
  unitPrice: number;
}

export interface WaMessageInput {
  greeting: string;
  lines: readonly WaLine[];
  /** Mis. "tiktok / bio" dari UTM. */
  source?: string | null;
  note?: string | null;
  /** Diisi setelah pesanan tercatat (F3): nomor order, kode promo, dan tautan status pembeli. */
  orderNumber?: string | null;
  promo?: { code: string; discount: number } | null;
  statusUrl?: string | null;
}

function lineText(index: number, l: WaLine, compact: boolean): string {
  const label = compact
    ? `${l.brand} ${l.name}`
    : `${l.brand} ${l.name}${l.color ? ` (${l.color})` : ""}`;
  const size = l.size ? ` · size ${l.size}` : "";
  return `${index}. ${label}${size} · ${l.qty}x · ${formatRupiahCompact(l.unitPrice * l.qty)}`;
}

export function buildTitipanMessage(input: WaMessageInput, compact = false): string {
  const subtotal = input.lines.reduce((sum, l) => sum + l.unitPrice * l.qty, 0);
  const total = subtotal - (input.promo?.discount ?? 0);
  const rows = input.lines.map((l, i) => lineText(i + 1, l, compact));
  const greeting = input.greeting.replace(/:?\s*$/, "");
  const parts = [
    input.orderNumber ? `${greeting} (order ${input.orderNumber}):` : `${greeting}:`,
    ...rows,
  ];
  if (input.promo)
    parts.push(`Kode ${input.promo.code}: -${formatRupiahCompact(input.promo.discount)}`);
  parts.push(`Estimasi total: ${formatRupiahCompact(total)}`);
  if (input.note?.trim()) parts.push(`Catatan: ${input.note.trim()}`);
  parts.push("Tolong dicek stoknya ya.");
  if (input.statusUrl) parts.push(`Status: ${input.statusUrl}`);
  if (input.source) parts.push(`Source: ${input.source}`);
  return parts.join("\n");
}

export function normalizeWaNumber(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;
  const normalized = digits.startsWith("62")
    ? digits
    : digits.startsWith("0")
      ? `62${digits.slice(1)}`
      : digits.startsWith("8")
        ? `62${digits}`
        : digits;
  return /^62\d{8,13}$/.test(normalized) ? normalized : null;
}

export function buildWaUrl(number: string, text: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export interface TitipanLink {
  /** Tautan yang dibuka. Bisa berisi versi singkat bila pesan terlalu panjang. */
  url: string;
  /** Pesan lengkap, untuk tombol "Salin pesan". */
  fullText: string;
  /** True bila tautan memuat versi singkat. */
  shortened: boolean;
}

export function buildTitipanLink(number: string, input: WaMessageInput): TitipanLink {
  const fullText = buildTitipanMessage(input);
  const full = buildWaUrl(number, fullText);
  if (full.length <= WA_URL_MAX_CHARS) return { url: full, fullText, shortened: false };

  const compactText = buildTitipanMessage(input, true);
  const compact = buildWaUrl(number, compactText);
  if (compact.length <= WA_URL_MAX_CHARS) return { url: compact, fullText, shortened: true };

  // Masih terlalu panjang: kurangi baris dari belakang dan sebut sisanya.
  let keep = input.lines.length;
  while (keep > 1) {
    keep -= 1;
    const hidden = input.lines.length - keep;
    const text =
      buildTitipanMessage({ ...input, lines: input.lines.slice(0, keep), note: undefined }, true) +
      `\n(+${hidden} barang lagi, daftar lengkap menyusul)`;
    const url = buildWaUrl(number, text);
    if (url.length <= WA_URL_MAX_CHARS) return { url, fullText, shortened: true };
  }
  return {
    url: buildWaUrl(
      number,
      buildTitipanMessage({ ...input, lines: input.lines.slice(0, 1) }, true),
    ),
    fullText,
    shortened: true,
  };
}
