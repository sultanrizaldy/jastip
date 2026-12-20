"use server";

import { getProductsByIds } from "@/lib/queries/products";
import { getPublicSettings } from "@/lib/queries/settings";
import { estimateTotal } from "@/lib/pricing";
import { titipanSchema } from "@/lib/schemas/titipan";
import { buildTitipanLink, buildTitipanMessage } from "@/lib/whatsapp";

export interface PricedTitipanLine {
  productId: string;
  size: string | null;
  qty: number;
  unitPrice: number;
  ecommerce: number | null;
  available: boolean;
}

export type PriceTitipanResult =
  | {
      ok: true;
      lines: PricedTitipanLine[];
      total: number;
      saved: number;
      /** Pesan lengkap dan tautan WhatsApp; hanya berisi barang yang tersedia. */
      message: string;
      url: string;
      shortened: boolean;
      removed: number;
    }
  | { ok: false; error: string };

/**
 * Menghitung ulang Titipan di server. Klien hanya mengirim id, ukuran, dan jumlah;
 * harga selalu dari database (CLAUDE.md aturan 7). Data pembeli tidak dicatat.
 */
export async function priceTitipan(input: unknown): Promise<PriceTitipanResult> {
  const parsed = titipanSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false, error: "Titipan tidak valid. Muat ulang halaman lalu coba lagi." };
  const { items, note, source } = parsed.data;

  let products;
  let settings;
  try {
    [products, settings] = await Promise.all([
      getProductsByIds([...new Set(items.map((i) => i.productId))]),
      getPublicSettings(),
    ]);
  } catch {
    return { ok: false, error: "Harga belum bisa dicek. Coba lagi sebentar." };
  }
  const byId = new Map(products.map((p) => [p.id, p]));

  const lines: PricedTitipanLine[] = items.map((i) => {
    const p = byId.get(i.productId);
    return {
      productId: i.productId,
      size: i.size,
      qty: i.qty,
      unitPrice: p?.price.effective ?? 0,
      ecommerce: p?.price.ecommerce ?? null,
      available: p?.status === "available",
    };
  });
  const live = lines.filter((l) => l.available);
  if (live.length === 0) return { ok: false, error: "Barang di Titipan sudah tidak tersedia." };

  const waLines = live.map((l) => {
    const p = byId.get(l.productId)!;
    return {
      brand: p.brand.name,
      name: p.name,
      color: p.color,
      size: l.size,
      qty: l.qty,
      unitPrice: l.unitPrice,
    };
  });
  const input2 = { greeting: settings.whatsapp.greeting, lines: waLines, note, source };
  const link = buildTitipanLink(settings.whatsapp.number, input2);
  const saved = live.reduce(
    (s, l) =>
      l.ecommerce && l.ecommerce > l.unitPrice ? s + (l.ecommerce - l.unitPrice) * l.qty : s,
    0,
  );

  return {
    ok: true,
    lines,
    total: estimateTotal(live),
    saved,
    message: buildTitipanMessage(input2),
    url: link.url,
    shortened: link.shortened,
    removed: lines.length - live.length,
  };
}
