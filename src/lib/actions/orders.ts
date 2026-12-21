"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { RateLimiter } from "@/lib/analytics/event";
import { requestFacts } from "@/lib/analytics/record";
import { fixturesEnabled } from "@/lib/fixtures";
import { estimateOrder } from "@/lib/orders/estimate";
import { normalizeCode, type PromoCodeRule } from "@/lib/orders/promo-code";
import { buyerCanCancel, buyerCanUploadProof } from "@/lib/orders/status";
import { isPublicToken, newPublicToken } from "@/lib/orders/token";
import { getProductsByIds } from "@/lib/queries/products";
import { getPublicSettings } from "@/lib/queries/settings";
import { CURRENT_PRIVACY_VERSION, createOrderSchema } from "@/lib/schemas/order";
import { MAX_ITEMS_PER_TITIPAN } from "@/lib/pricing";
import { titipanItemSchema } from "@/lib/schemas/titipan";
import { getStorage } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildTitipanLink } from "@/lib/whatsapp";
import { fail, type ActionResult } from "./result";

const SAMPLE_MODE = "Mode contoh: pesanan tidak disimpan. Hubungkan Supabase untuk menyimpan.";
const previewSchema = z.object({
  items: z.array(titipanItemSchema).min(1).max(MAX_ITEMS_PER_TITIPAN),
  promoCode: z.string().trim().max(24).optional(),
});
const byIp = new RateLimiter(5, 60 * 60_000);
const byWa = new RateLimiter(3, 60 * 60_000);

type Db = ReturnType<typeof createAdminClient>;

/** Kode promo beserta aturan promosinya, dibaca di server. Null bila tidak ada. */
async function lookupPromo(
  db: Db,
  code: string,
): Promise<{ id: string; rule: PromoCodeRule } | null> {
  const row = await db
    .from("promo_codes")
    .select(
      "id, code, max_uses, used_count, per_customer_limit, starts_at, ends_at, is_active, promotions ( kind, value, min_subtotal )",
    )
    .eq("code", code)
    .maybeSingle();
  if (!row.data) return null;
  const promo = Array.isArray(row.data.promotions) ? row.data.promotions[0] : row.data.promotions;
  if (!promo) return null;
  return {
    id: row.data.id,
    rule: {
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
    },
  };
}

export interface OrderPreview {
  subtotal: number;
  fee: number;
  discount: number;
  total: number;
  promoCode: string | null;
}

/** Hitung ulang estimasi dan cek kode promo untuk layar data pembeli. Tidak menyimpan apa pun. */
export async function previewOrder(input: unknown): Promise<ActionResult<OrderPreview>> {
  const parsed = previewSchema.safeParse(input);
  if (!parsed.success) return fail("Titipan tidak valid. Muat ulang halaman lalu coba lagi.");
  const { items, promoCode } = parsed.data;
  let products;
  try {
    products = await getProductsByIds([...new Set(items.map((i) => i.productId))]);
  } catch {
    return fail("Harga belum bisa dicek. Coba lagi sebentar.");
  }
  const byId = new Map(products.map((p) => [p.id, p]));
  const lines = items
    .filter((i) => byId.get(i.productId)?.status === "available")
    .map((i) => ({
      unitPrice: byId.get(i.productId)!.price.effective,
      unitFee: byId.get(i.productId)!.price.fee,
      qty: i.qty,
    }));
  if (lines.length === 0) return fail("Barang di Titipan sudah tidak tersedia.");
  const code = promoCode ? normalizeCode(promoCode) : "";
  const found = code && !fixturesEnabled() ? await lookupPromo(createAdminClient(), code) : null;
  const est = estimateOrder(lines, found?.rule ?? null, { codeGiven: Boolean(code) });
  if (est.promoError) return fail(est.promoError, "promoCode");
  return {
    ok: true,
    data: {
      subtotal: est.subtotal,
      fee: est.fee,
      discount: est.discount,
      total: est.total,
      promoCode: est.promo?.code ?? null,
    },
  };
}

export interface CreatedOrder {
  number: string;
  token: string;
  url: string;
  message: string;
  shortened: boolean;
  total: number;
  discount: number;
}

// Read straight from the environment so sample mode works without Supabase variables.
const statusUrl = (token: string) =>
  `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/pesanan/${token}`;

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
  const code = v.promoCode ? normalizeCode(v.promoCode) : "";
  const found = code ? await lookupPromo(db, code) : null;
  const promoCodeId = found?.id ?? null;
  const rule = found?.rule ?? null;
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

const PROOF_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const PROOF_MAX_BYTES = 5 * 1024 * 1024;
const MAX_PENDING_PROOFS = 5;
const byProofIp = new RateLimiter(10, 60 * 60_000);

/**
 * Pembeli mengunggah bukti transfer (ORDERS 5). Satu foto per unggahan, maksimal lima yang menunggu.
 * Foto masuk ke bucket privat `payment-proofs`; hanya admin yang melihatnya lewat URL bertanda tangan.
 * Nominal diisi admin saat verifikasi, jadi barisnya dibuat sebesar sisa tagihan.
 */
export async function uploadPaymentProof(formData: FormData): Promise<ActionResult> {
  const token = String(formData.get("token") ?? "");
  const file = formData.get("proof");
  if (!isPublicToken(token) || !(file instanceof File))
    return fail("Pilih foto bukti transfer dulu.");
  if (!(file.type in PROOF_MIME)) return fail("Format foto harus JPG, PNG, atau WebP.");
  if (file.size === 0 || file.size > PROOF_MAX_BYTES) return fail("Ukuran foto maksimal 5 MB.");
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  if (!byProofIp.allow(requestFacts(await headers()).ip))
    return fail("Terlalu banyak unggahan. Coba lagi nanti.");

  const db = createAdminClient();
  const { data: o } = await db
    .from("orders")
    .select("id, status, payment_state, subtotal_estimated, discount_total, total_confirmed")
    .eq("public_token", token)
    .maybeSingle();
  if (!o) return fail("Pesanan tidak ditemukan.");
  if (!buyerCanUploadProof(o.status, o.payment_state))
    return fail("Pesanan ini belum menunggu pembayaran.");

  const pending = await db.from("payments").select("id, amount, state, kind").eq("order_id", o.id);
  const rows = pending.data ?? [];
  if (rows.filter((p) => p.state === "submitted").length >= MAX_PENDING_PROOFS)
    return fail("Sudah ada lima bukti yang menunggu diperiksa. Tunggu admin memeriksanya.");
  const due = o.total_confirmed ?? o.subtotal_estimated - o.discount_total;
  const paid = rows
    .filter((p) => p.state === "verified" && p.kind === "payment")
    .reduce((s, p) => s + p.amount, 0);

  const path = `${o.id}/${crypto.randomUUID()}.${PROOF_MIME[file.type]}`;
  const storage = getStorage();
  try {
    await storage.put("payment-proofs", path, await file.arrayBuffer(), file.type);
  } catch {
    return fail("Belum bisa mengunggah. Coba lagi sebentar.");
  }
  const ins = await db.from("payments").insert({
    order_id: o.id,
    kind: "payment",
    method: "bank_transfer",
    amount: Math.max(1, due - paid),
    proof_path: path,
  });
  if (ins.error) {
    await storage.remove("payment-proofs", [path]).catch(() => undefined);
    return fail("Belum bisa menyimpan bukti. Coba lagi sebentar.");
  }
  await db.from("order_events").insert({
    order_id: o.id,
    kind: "payment",
    actor_type: "buyer",
    note: "Bukti transfer diunggah",
  });
  return { ok: true };
}
