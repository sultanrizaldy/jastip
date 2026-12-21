import "server-only";
import { fixtureCatalog, fixturesEnabled } from "@/lib/fixtures";
import { fixturePromotions } from "@/lib/fixtures/promotions";
import { isPromotionLive, type Promotion } from "@/lib/promotions";
import { promotionRow, toPromotion } from "@/lib/queries/promotions";
import type { ProductCardData } from "@/lib/queries/products";
import { toCard } from "@/lib/queries/products";
import { createServerSupabase } from "@/lib/supabase/server";
import { z } from "zod";

export type PromoStatus = "live" | "scheduled" | "ended" | "off";

export interface AdminPromotion extends Promotion {
  status: PromoStatus;
}

export function promoStatus(p: Promotion, now = new Date()): PromoStatus {
  if (!p.isActive) return "off";
  if (isPromotionLive(p, now)) return "live";
  if (p.startsAt && Date.parse(p.startsAt) > now.getTime()) return "scheduled";
  return "ended";
}

const COLS = "id,name,kind,value,scope,scope_ids,priority,stackable,starts_at,ends_at,is_active";

/** Semua promosi harga, termasuk yang mati dan sudah berakhir. Promo fee belum dikelola di sini. */
export async function listAdminPromotions(): Promise<AdminPromotion[]> {
  let rows: Promotion[];
  if (fixturesEnabled()) rows = fixturePromotions;
  else {
    const { data, error } = await (
      await createServerSupabase()
    )
      .from("promotions")
      .select(COLS)
      .in("kind", ["price_percent_off", "price_amount_off"])
      // Companion rows of promo codes ("Kode X") are managed under Pesanan > Kode promo.
      .not("name", "like", "Kode %")
      .order("priority")
      .order("created_at", { ascending: false });
    if (error) throw error;
    rows = z
      .array(promotionRow)
      .parse(data ?? [])
      .map(toPromotion);
  }
  return rows.map((p) => ({ ...p, status: promoStatus(p) }));
}

/** Katalog untuk pratinjau dampak: sampai 1000 barang, cukup untuk skala toko ini. */
export async function loadCatalogForImpact(): Promise<ProductCardData[]> {
  if (fixturesEnabled()) return fixtureCatalog;
  const { data, error } = await (
    await createServerSupabase()
  )
    .from("v_products_public")
    .select("*")
    .eq("is_visible", true)
    .limit(1000);
  if (error) throw error;
  // toCard menerima baris view; tipe tepatnya divalidasi di queries/products.
  return (data ?? []).map((r) => toCard(r as Parameters<typeof toCard>[0]));
}
