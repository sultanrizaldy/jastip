"use server";

import { revalidateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/session";
import { applyPriceOp } from "@/lib/admin/bulk";
import { fixturesEnabled } from "@/lib/fixtures";
import { TAGS } from "@/lib/queries/cache";
import { PRODUCT_STATUSES } from "@/lib/schemas/product";
import { createServerSupabase } from "@/lib/supabase/server";
import { fail, type ActionResult } from "./result";
import { done, doneWith } from "./done";

const MAX_IDS = 500;
const ids = z.array(z.uuid()).min(1).max(MAX_IDS);

const opSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("status"), status: z.enum(PRODUCT_STATUSES) }),
  z.object({
    kind: z.literal("price"),
    mode: z.enum(["percent", "rupiah"]),
    direction: z.enum(["up", "down"]),
    amount: z.number().int().min(1).max(100_000_000),
    roundTo: z.number().int().min(0).max(100_000).optional(),
  }),
]);

/** Nilai lama untuk membatalkan aksi (undo 10 detik, ADMIN 6.4). Dibuat server, bukan klien. */
export interface BulkUndo {
  kind: "status" | "price";
  rows: { id: string; value: string | number }[];
}

/**
 * Aksi massal. Harga baru SELALU dihitung server dari harga tersimpan (aturan 7); klien hanya mengirim
 * id dan operasi. Satu panggilan = satu operasi yang bisa dibatalkan.
 */
export async function applyBulk(
  idList: unknown,
  opInput: unknown,
): Promise<ActionResult<{ changed: number; undo: BulkUndo }>> {
  await requireAdmin(["owner", "editor"]);
  const i = ids.safeParse(idList);
  const op = opSchema.safeParse(opInput);
  if (!i.success) return fail(`Pilih 1 sampai ${MAX_IDS} produk.`);
  if (!op.success) return fail("Operasi tidak valid.");
  if (fixturesEnabled())
    return fail("Mode contoh: perubahan tidak disimpan. Hubungkan Supabase untuk menyimpan.");

  const db = await createServerSupabase();
  const { data: current, error } = await db
    .from("products")
    .select("id, status, selling_price")
    .in("id", i.data);
  if (error || !current) return fail("Belum bisa membaca produk terpilih. Coba lagi.");

  let undo: BulkUndo;
  if (op.data.kind === "status") {
    undo = { kind: "status", rows: current.map((r) => ({ id: r.id, value: r.status })) };
    const { error: e } = await db
      .from("products")
      .update({ status: op.data.status })
      .in("id", i.data);
    if (e)
      return fail(
        e.message.includes("photo")
          ? "Ada produk tanpa foto yang belum bisa ditayangkan."
          : "Belum bisa mengubah status.",
      );
  } else {
    undo = { kind: "price", rows: current.map((r) => ({ id: r.id, value: r.selling_price })) };
    for (const r of current) {
      const next = applyPriceOp(r.selling_price, op.data);
      const { error: e } = await db.from("products").update({ selling_price: next }).eq("id", r.id);
      if (e) return fail("Sebagian harga belum berubah. Muat ulang lalu cek hasilnya.");
    }
  }
  revalidateTag(TAGS.products, "max");
  return doneWith({ changed: current.length, undo });
}

const undoSchema = z.object({
  kind: z.enum(["status", "price"]),
  rows: z
    .array(
      z.object({
        id: z.uuid(),
        value: z.union([z.string().max(20), z.number().int().min(0).max(1_000_000_000)]),
      }),
    )
    .min(1)
    .max(MAX_IDS),
});

export async function undoBulk(input: unknown): Promise<ActionResult> {
  await requireAdmin(["owner", "editor"]);
  const p = undoSchema.safeParse(input);
  if (!p.success) return fail("Data pembatalan tidak valid.");
  if (fixturesEnabled()) return fail("Mode contoh.");
  const db = await createServerSupabase();
  for (const r of p.data.rows) {
    const patch =
      p.data.kind === "status"
        ? z.enum(PRODUCT_STATUSES).safeParse(r.value).success
          ? { status: r.value as string }
          : null
        : typeof r.value === "number"
          ? { selling_price: r.value }
          : null;
    if (!patch) return fail("Nilai pembatalan tidak valid.");
    const { error } = await db.from("products").update(patch).eq("id", r.id);
    if (error) return fail("Sebagian perubahan belum bisa dibatalkan.");
  }
  revalidateTag(TAGS.products, "max");
  return done();
}
