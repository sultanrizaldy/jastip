import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin/session";
import { toCsv, type CsvRecord } from "@/lib/admin/csv";
import { fixtureAdminRows, fixturesEnabled } from "@/lib/fixtures";
import { createServerSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Ekspor seluruh katalog ke CSV dengan kolom yang sama dengan templat impor. Hanya admin. */
export async function GET() {
  const session = await getAdminSession();
  if (!session || session.role === "cashier")
    return new NextResponse("Tidak berwenang", { status: 403 });

  let records: CsvRecord[];
  if (fixturesEnabled()) {
    records = fixtureAdminRows().map((r) => ({
      slug: r.slug,
      brand: r.brand,
      category: r.category,
      name: r.name,
      color: r.color ?? "",
      selling_price: String(r.sellingPrice),
      ecommerce_price: r.ecommercePrice ? String(r.ecommercePrice) : "",
      status: r.status,
    }));
  } else {
    const db = await createServerSupabase();
    const { data, error } = await db
      .from("products")
      .select(
        "legacy_id, slug, name, color, description, store_price, store_sale_price, fee, selling_price, ecommerce_price, ecommerce_url, status, published_at, brand:brands(name), category:categories(name), product_variants(size_label, sort_order)",
      )
      .order("created_at")
      .limit(10_000);
    if (error) return new NextResponse("Gagal membaca katalog", { status: 500 });
    const one = <T>(v: T | T[] | null) => (Array.isArray(v) ? v[0] : v);
    records = (data ?? []).map((r) => ({
      legacy_id: r.legacy_id ?? "",
      slug: r.slug,
      brand: one(r.brand as { name: string } | { name: string }[] | null)?.name ?? "",
      category: one(r.category as { name: string } | { name: string }[] | null)?.name ?? "",
      name: r.name,
      color: r.color ?? "",
      store_price: String(r.store_price),
      store_sale_price: r.store_sale_price === null ? "" : String(r.store_sale_price),
      fee: String(r.fee),
      selling_price: String(r.selling_price),
      ecommerce_price: r.ecommerce_price === null ? "" : String(r.ecommerce_price),
      ecommerce_url: r.ecommerce_url ?? "",
      status: r.status,
      published_at: r.published_at ?? "",
      sizes: [...(r.product_variants as { size_label: string; sort_order: number }[])]
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((v) => v.size_label)
        .join("|"),
      description: r.description ?? "",
    }));
  }
  return new NextResponse(toCsv(records), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="katalog-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
