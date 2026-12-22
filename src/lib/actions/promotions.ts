"use server";

import { revalidateTag } from "next/cache";
import { loadCatalogForImpact } from "@/lib/admin/promotions";
import { requireAdmin } from "@/lib/admin/session";
import { fixturesEnabled } from "@/lib/fixtures";
import { promotionImpact, type Promotion, type PromotionImpact } from "@/lib/promotions";
import { TAGS } from "@/lib/queries/cache";
import { getPricePromotions } from "@/lib/queries/promotions";
import { promotionInputSchema, type PromotionInput } from "@/lib/schemas/promotion";
import { createServerSupabase } from "@/lib/supabase/server";
import { fail, type ActionResult } from "./result";
import { done } from "./done";

const SAMPLE_MODE = "Mode contoh: perubahan tidak disimpan. Hubungkan Supabase untuk menyimpan.";

function dbMessage(error: { code?: string; message: string }): string {
  if (error.code === "42501") return "Kamu tidak punya izin untuk perubahan ini.";
  if (error.code === "23514") return "Ada isian yang melewati batas. Cek lagi.";
  return "Belum bisa menyimpan. Coba lagi sebentar.";
}

const bust = () => {
  revalidateTag(TAGS.marketing, "max");
  revalidateTag(TAGS.products, "max");
};

const toDraft = (id: string, v: PromotionInput): Promotion => ({
  id,
  name: v.name,
  kind: v.kind,
  value: v.value,
  scope: v.scope,
  scopeIds: v.scopeIds,
  priority: v.priority,
  stackable: v.stackable,
  startsAt: v.startsAt,
  endsAt: v.endsAt,
  isActive: v.isActive,
});

export async function savePromotion(id: string | null, input: unknown): Promise<ActionResult> {
  const session = await requireAdmin(["owner", "editor"]);
  const p = promotionInputSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]!.message, String(p.error.issues[0]!.path[0]));
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const v = p.data;
  const row = {
    name: v.name,
    kind: v.kind,
    value: v.value,
    scope: v.scope,
    scope_ids: v.scope === "all" ? [] : v.scopeIds,
    priority: v.priority,
    stackable: v.stackable,
    is_active: v.isActive,
    starts_at: v.startsAt,
    ends_at: v.endsAt,
    updated_by: session.userId,
  };
  const db = await createServerSupabase();
  const { error } = id
    ? await db.from("promotions").update(row).eq("id", id)
    : await db.from("promotions").insert({ ...row, created_by: session.userId });
  if (error) return fail(dbMessage(error));
  bust();
  return done();
}

export async function togglePromotion(id: string, isActive: boolean): Promise<ActionResult> {
  const session = await requireAdmin(["owner", "editor"]);
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const { error } = await (
    await createServerSupabase()
  )
    .from("promotions")
    .update({ is_active: isActive, updated_by: session.userId })
    .eq("id", id);
  if (error) return fail(dbMessage(error));
  bust();
  return done();
}

export async function deletePromotion(id: string): Promise<ActionResult> {
  await requireAdmin(["owner", "editor"]);
  if (fixturesEnabled()) return fail(SAMPLE_MODE);
  const { error } = await (await createServerSupabase()).from("promotions").delete().eq("id", id);
  if (error) return fail(dbMessage(error));
  bust();
  return done();
}

/** Pratinjau dampak (ADMIN 8): berapa barang terdampak, contoh harga, dan promosi lain yang bertabrakan. */
export async function previewPromotion(
  id: string | null,
  input: unknown,
): Promise<ActionResult<PromotionImpact>> {
  await requireAdmin(["owner", "editor"]);
  const p = promotionInputSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]!.message, String(p.error.issues[0]!.path[0]));
  const [catalog, others] = await Promise.all([loadCatalogForImpact(), getPricePromotions()]);
  return {
    ok: true,
    data: promotionImpact(toDraft(id ?? "draft", p.data), catalog, others),
  };
}
