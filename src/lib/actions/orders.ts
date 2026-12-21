"use server";

import { headers } from "next/headers";
import { RateLimiter } from "@/lib/analytics/event";
import { requestFacts } from "@/lib/analytics/record";
import { fixturesEnabled } from "@/lib/fixtures";
import { estimateOrder } from "@/lib/orders/estimate";
import { normalizeCode, type PromoCodeRule } from "@/lib/orders/promo-code";
import { buyerCanCancel } from "@/lib/orders/status";
import { newPublicToken } from "@/lib/orders/token";
import { getProductsByIds } from "@/lib/queries/products";
import { getPublicSettings } from "@/lib/queries/settings";
import { CURRENT_PRIVACY_VERSION, createOrderSchema } from "@/lib/schemas/order";
import { createAdminClient } from "@/lib/supabase/admin";
import { publicEnv } from "@/lib/env";
import { buildTitipanLink } from "@/lib/whatsapp";
import { fail, type ActionResult } from "./result";

const SAMPLE_MODE = "Mode contoh: pesanan tidak disimpan. Hubungkan Supabase untuk menyimpan.";
const byIp = new RateLimiter(5, 60 * 60_000);
const byWa = new RateLimiter(3, 60 * 60_000);

export interface CreatedOrder {
  number: string;
  token: string;
  url: string;
  message: string;
  shortened: boolean;
  total: number;
  discount: number;
}

const statusUrl = (token: string) => `${publicEnv().NEXT_PUBLIC_SITE_URL}/pesanan/${token}`;

/**
 * Mencatat Titipan sebagai pesanan (ORDERS 2). Harga, fee, dan potongan dihitung ulang di server dari
 * database; yang dipercaya dari klien hanya id barang, ukuran, jumlah, dan kode promo.
 * Aman dipanggil dua kali dengan `idempotencyKey` yang sama: yang kedua mengembalikan pesanan yang sama.
 */
export async function createOrder(input: unknown): Promise<ActionResult<CreatedOrder>> {
  const parsed = createOrderSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0]!;
    return fail(issue.message, String(issue.path[0] ?? ""));
  }
  const v = parsed.data;

  const facts = requestFacts(await headers());
  if (!byIp.allow(facts.ip) || !byWa.allow(v.whatsapp))
    return fail("Terlalu banyak pesanan. Coba lagi nanti, atau tanya admin langsung di WhatsApp.");

  let products;
  let settings;
  try {
    [products, settings] = await Promise.all([
      getProductsByIds([...new Set(v.items.map((i) => i.productId))]),
      getPublicSettings(),
    ]);
  } catch {
    return fail("Harga belum bisa dicek. Coba lagi sebentar.");
  }
  const byId = new Map(products.map((p) => [p.id, p]));
  const live = v.items.filter((i) => byId.get(i.productId)?.status === "available");
  if (live.length === 0) return fail("Barang di Titipan sudah tidak tersedia.");
  if (live.length !== v.items.length)
    return fail("Ada barang yang baru saja habis. Buka Titipan untuk memperbaruinya.");

  const lines = live.map((i) => {
    const p = byId.get(i.productId)!;
    return { item: i, product: p, unitPrice: p.price.effective, unitFee: p.price.fee, qty: i.qty };
  });
  const waLines = lines.map((l) => ({
    brand: l.product.brand.name,
    name: l.product.name,
    color: l.product.color,
    size: l.item.size,
    qty: l.qty,
    unitPrice: l.unitPrice,
  }));

  if (fixturesEnabled()) {
    // Mode contoh: tidak ada yang disimpan. Mengarah ke pesanan contoh agar alurnya bisa dicoba.
    const code = v.promoCode ? normalizeCode(v.promoCode) : "";
    const est = estimateOrder(lines, null, { codeGiven: Boolean(code) });
    if (est.promoError) return fail(est.promoError, "promoCode");
    const token = "demomenunggucek".padEnd(22, "x");
    const number = "JP-261220-014";
    const link = buildTitipanLink(settings.whatsapp.number, {
      greeting: settings.whatsapp.greeting,
      lines: waLines,
      note: v.note,
      orderNumber: number,
      statusUrl: statusUrl(token),
    });
    return {
      ok: true,
      data: {
        number,
        token,
        url: link.url,
        message: link.fullText,
        shortened: link.shortened,
        total: est.total,
        discount: 0,
      },
    };
  }

  const db = createAdminClient();
  const existing = async (): Promise<ActionResult<CreatedOrder> | null> => {
    const dup = await db
      .from("orders")
      .select("number, public_token, subtotal_estimated, discount_total")
      .eq("idempotency_key", v.idempotencyKey)
      .maybeSingle();
    if (!dup.data) return null;
    const link = buildTitipanLink(settings.whatsapp.number, {
      greeting: settings.whatsapp.greeting,
      lines: waLines,
      note: v.note,
      orderNumber: dup.data.number,
      statusUrl: statusUrl(dup.data.public_token),
    });
    return {
      ok: true,
      data: {
        number: dup.data.number,
        token: dup.data.public_token,
        url: link.url,
        message: link.fullText,
        shortened: link.shortened,
        total: dup.data.subtotal_estimated - dup.data.discount_total,
        discount: dup.data.discount_total,
      },
    };
  };
  const again = await existing();
  if (again) return again;

  // Pelanggan: satu baris per nomor WhatsApp.
  const now = new Date().toISOString();
  const cust = await db
    .from("customers")
    .upsert(
      {
        name: v.name,
        whatsapp: v.whatsapp,
        consent_at: now,
        consent_version: CURRENT_PRIVACY_VERSION,
        marketing_opt_in: v.marketingOptIn,
      },
      { onConflict: "whatsapp" },
    )
    .select("id")
    .single();
  if (cust.error) return fail("Belum bisa menyimpan. Coba lagi sebentar.");

  // Kode promo: dibaca dari database, dihitung ulang, lalu diklaim secara atomik.
  let promoCodeId: string | null = null;
  let rule: PromoCodeRule | null = null;
  const code = v.promoCode ? normalizeCode(v.promoCode) : "";
  if (code) {
    const row = await db
      .from("promo_codes")
      .select(
        "id, code, max_uses, used_count, per_customer_limit, starts_at, ends_at, is_active, promotions ( kind, value, min_subtotal )",
      )
      .eq("code", code)
      .maybeSingle();
    const promo = row.data
      ? Array.isArray(row.data.promotions)
        ? row.data.promotions[0]
        : row.data.promotions
      : null;
    if (row.data && promo) {
      promoCodeId = row.data.id;
      rule = {
        code: row.data.code,
        kind: promo.kind,
        value: promo.value,
        minSubtotal: promo.min_subtotal,
        maxUses: row.data.max_uses,
        usedCount: row.data.used_count,
        perCustomerLimit: row.data.per_customer_limit,
        startsAt: row.data.starts_at,
        endsAt: row.data.ends_at,
        isActive: row.data.is_active,
      };
    }
  }
  let usedByCustomer = 0;
  if (promoCodeId) {
    const used = await db
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("customer_id", cust.data.id)
      .eq("promo_code_id", promoCodeId)
      .neq("status", "cancelled");
    usedByCustomer = used.count ?? 0;
  }
  const est = estimateOrder(lines, rule, { codeGiven: Boolean(code), usedByCustomer });
  if (est.promoError) return fail(est.promoError, "promoCode");
  let claimed = false;
  if (est.promo && promoCodeId) {
    const claim = await db.rpc("claim_promo_code", { p_code: promoCodeId });
    if (claim.error || claim.data !== true) return fail("Kode sudah habis dipakai.", "promoCode");
    claimed = true;
  }
  const release = async () => {
    if (claimed && promoCodeId) await db.rpc("release_promo_code", { p_code: promoCodeId });
  };

  const batch = await db.from("batches").select("id").eq("status", "open").maybeSingle();

  // Nomor dari database (urut per hari); ulangi bila dua pesanan berebut nomor yang sama.
  let order: { id: string; number: string; public_token: string } | null = null;
  for (let attempt = 0; attempt < 3 && !order; attempt++) {
    const num = await db.rpc("next_order_number");
    if (num.error || typeof num.data !== "string") break;
    const token = newPublicToken();
    const ins = await db
      .from("orders")
      .insert({
        number: num.data,
        public_token: token,
        customer_id: cust.data.id,
        batch_id: batch.data?.id ?? null,
        fulfillment: v.fulfillment,
        address: v.fulfillment === "pickup" ? null : v.address,
        buyer_note: v.note ?? null,
        subtotal_estimated: est.subtotal,
        fee_total: est.fee,
        discount_total: est.discount,
        promo_code_id: est.promo ? promoCodeId : null,
        source: v.source ?? null,
        medium: v.medium ?? null,
        campaign: v.campaign ?? null,
        idempotency_key: v.idempotencyKey,
      })
      .select("id, number, public_token")
      .single();
    if (!ins.error) order = ins.data;
    else if (ins.error.code !== "23505") break;
  }
  if (!order) {
    await release();
    // Tap dua kali yang berbalapan: pesanan pertama sudah tersimpan, kembalikan itu.
    return (await existing()) ?? fail("Belum bisa menyimpan. Coba lagi sebentar.");
  }

  const rows = lines.map((l) => ({
    order_id: order.id,
    product_id: l.product.id,
    brand_name: l.product.brand.name,
    product_name: l.product.name,
    color: l.product.color,
    size_label: l.item.size,
    image_path: l.product.cover?.path ?? null,
    qty: l.qty,
    unit_price: l.unitPrice,
    unit_fee: l.unitFee,
    ecommerce_price: l.product.price.ecommerce,
  }));
  const items = await db.from("order_items").insert(rows);
  if (items.error) {
    await db.from("orders").delete().eq("id", order.id);
    await release();
    return fail("Belum bisa menyimpan. Coba lagi sebentar.");
  }
  await db
    .from("order_events")
    .insert({ order_id: order.id, kind: "status", to_status: "submitted", actor_type: "buyer" });

  const link = buildTitipanLink(settings.whatsapp.number, {
    greeting: settings.whatsapp.greeting,
    lines: waLines,
    note: v.note,
    orderNumber: order.number,
    promo: est.promo,
    statusUrl: statusUrl(order.public_token),
  });
  return {
    ok: true,
    data: {
      number: order.number,
      token: order.public_token,
      url: link.url,
      message: link.fullText,
      shortened: link.shortened,
      total: est.total,
      discount: est.discount,
    },
  };
}

/** Pembeli membatalkan pesanannya sendiri, hanya sebelum dibayar (ORDERS 8). */
export async function cancelOrderByBuyer(token: string): Promise<ActionResult> {
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const db = createAdminClient();
  const { data } = await db
    .from("orders")
    .select("id, status, payment_state")
    .eq("public_token", token)
    .maybeSingle();
  if (!data) return fail("Pesanan tidak ditemukan.");
  if (!buyerCanCancel(data.status, data.payment_state))
    return fail("Pesanan ini sudah dibayar. Hubungi admin untuk membatalkan.");
  const { error } = await db
    .from("orders")
    .update({ status: "cancelled", cancel_reason: "Dibatalkan oleh pembeli" })
    .eq("id", data.id);
  if (error) return fail("Belum bisa membatalkan. Coba lagi sebentar.");
  await db.from("order_events").insert({
    order_id: data.id,
    kind: "status",
    from_status: data.status,
    to_status: "cancelled",
    actor_type: "buyer",
  });
  return { ok: true };
}
