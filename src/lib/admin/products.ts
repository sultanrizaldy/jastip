import "server-only";
import { fixtureAdminRows, fixtureCatalog, fixturesEnabled } from "@/lib/fixtures";
import { createServerSupabase } from "@/lib/supabase/server";
import {
  ADMIN_PAGE_SIZE,
  type AdminFilters,
  type ProductStatus,
} from "@/lib/schemas/admin-filters";

export interface AdminProductRow {
  id: string;
  slug: string;
  name: string;
  color: string | null;
  brand: string;
  category: string;
  status: ProductStatus;
  sellingPrice: number;
  savePct: number | null;
  ecommercePrice: number | null;
  publishedAt: string | null;
  updatedAt: string;
  coverPath: string | null;
  imageCount: number;
}

export interface AdminProductPage {
  rows: AdminProductRow[];
  total: number;
  pageCount: number;
}

export interface CatalogHealth {
  live: number;
  draft: number;
  soldOut: number;
  noPhoto: number;
}

const SORT = {
  updated: { col: "updated_at", asc: false },
  name: { col: "name", asc: true },
  price: { col: "selling_price", asc: false },
  save: { col: "save_pct", asc: false },
  published: { col: "published_at", asc: false },
} as const;

/** Daftar produk untuk admin. Berjalan dengan sesi admin, jadi RLS ikut membatasi. */
export async function listAdminProducts(f: AdminFilters): Promise<AdminProductPage> {
  if (fixturesEnabled()) {
    let rows = fixtureAdminRows();
    if (f.q) {
      const q = f.q.toLowerCase();
      rows = rows.filter((r) => `${r.brand} ${r.name} ${r.color ?? ""}`.toLowerCase().includes(q));
    }
    if (f.status) rows = rows.filter((r) => r.status === f.status);
    if (f.issue === "no_photo") rows = rows.filter((r) => r.imageCount === 0);
    if (f.issue === "no_ecommerce") rows = rows.filter((r) => r.ecommercePrice === null);
    const s = SORT[f.sort];
    const key = {
      updated_at: "updatedAt",
      name: "name",
      selling_price: "sellingPrice",
      save_pct: "savePct",
      published_at: "publishedAt",
    }[s.col] as keyof AdminProductRow;
    rows = [...rows].sort((a, b) => {
      const av = (a[key] ?? "") as string | number;
      const bv = (b[key] ?? "") as string | number;
      return (av < bv ? -1 : av > bv ? 1 : 0) * (s.asc ? 1 : -1);
    });
    const start = (f.page - 1) * ADMIN_PAGE_SIZE;
    return {
      rows: rows.slice(start, start + ADMIN_PAGE_SIZE),
      total: rows.length,
      pageCount: Math.ceil(rows.length / ADMIN_PAGE_SIZE),
    };
  }

  const db = await createServerSupabase();
  let query = db
    .from("products")
    .select(
      "id, slug, name, color, status, selling_price, save_pct, ecommerce_price, published_at, updated_at, brand:brands(name), category:categories(name), product_images(storage_path, sort_order)",
      { count: "exact" },
    );
  if (f.status) query = query.eq("status", f.status);
  if (f.issue === "no_ecommerce") query = query.is("ecommerce_price", null);
  if (f.q) {
    // Nama saja; pencarian teks penuh admin memakai kolom `search` setelah E1.7 menyatukan indeksnya.
    query = query.ilike("name", `%${f.q.replace(/[%_]/g, " ")}%`);
  }
  const s = SORT[f.sort];
  const from = (f.page - 1) * ADMIN_PAGE_SIZE;
  const { data, count, error } = await query
    .order(s.col, { ascending: s.asc, nullsFirst: false })
    .range(from, from + ADMIN_PAGE_SIZE - 1);
  if (error) throw error;

  type Raw = {
    id: string;
    slug: string;
    name: string;
    color: string | null;
    status: ProductStatus;
    selling_price: number;
    save_pct: number | null;
    ecommerce_price: number | null;
    published_at: string | null;
    updated_at: string;
    brand: { name: string } | { name: string }[] | null;
    category: { name: string } | { name: string }[] | null;
    product_images: { storage_path: string; sort_order: number }[];
  };
  const one = <T>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);
  let rows = ((data ?? []) as unknown as Raw[]).map((r): AdminProductRow => {
    const imgs = [...r.product_images].sort((a, b) => a.sort_order - b.sort_order);
    return {
      id: r.id,
      slug: r.slug,
      name: r.name,
      color: r.color,
      brand: one(r.brand)?.name ?? "-",
      category: one(r.category)?.name ?? "-",
      status: r.status,
      sellingPrice: r.selling_price,
      savePct: r.save_pct,
      ecommercePrice: r.ecommerce_price,
      publishedAt: r.published_at,
      updatedAt: r.updated_at,
      coverPath: imgs[0]?.storage_path ?? null,
      imageCount: imgs.length,
    };
  });
  if (f.issue === "no_photo") rows = rows.filter((r) => r.imageCount === 0);
  const total = count ?? rows.length;
  return { rows, total, pageCount: Math.ceil(total / ADMIN_PAGE_SIZE) };
}

export async function getCatalogHealth(): Promise<CatalogHealth> {
  if (fixturesEnabled()) {
    const rows = fixtureAdminRows();
    return {
      live: rows.filter((r) => r.status === "available").length,
      draft: rows.filter((r) => r.status === "draft").length,
      soldOut: rows.filter((r) => r.status === "sold_out").length,
      noPhoto: rows.filter((r) => r.imageCount === 0).length,
    };
  }
  const db = await createServerSupabase();
  const count = async (status?: ProductStatus) => {
    let q = db.from("products").select("id", { count: "exact", head: true });
    if (status) q = q.eq("status", status);
    const { count: n, error } = await q;
    if (error) throw error;
    return n ?? 0;
  };
  const [live, draft, soldOut] = await Promise.all([
    count("available"),
    count("draft"),
    count("sold_out"),
  ]);
  const { count: withPhoto } = await db
    .from("product_images")
    .select("product_id", { count: "exact", head: true });
  const all = await count();
  return { live, draft, soldOut, noPhoto: Math.max(0, all - (withPhoto ?? 0)) };
}

export interface AdminProductDetail {
  id: string;
  slug: string;
  brandId: string;
  categoryId: string;
  name: string;
  color: string | null;
  description: string | null;
  storePrice: number;
  storeSalePrice: number | null;
  fee: number;
  sellingPrice: number;
  ecommercePrice: number | null;
  ecommerceUrl: string | null;
  status: ProductStatus;
  publishedAt: string | null;
  isFeatured: boolean;
  sourceUrl: string | null;
  adminNote: string | null;
  updatedAt: string;
  variants: { sizeLabel: string; state: "in_stock" | "limited" | "out" }[];
  images: {
    id: string;
    path: string;
    alt: string | null;
    handNote: string | null;
    ring: { x: number; y: number; w: number; h: number } | null;
  }[];
}

export async function getAdminProduct(id: string): Promise<AdminProductDetail | null> {
  if (fixturesEnabled()) {
    const p = fixtureCatalog.find((x) => x.id === id);
    if (!p) return null;
    return {
      id: p.id,
      slug: p.slug,
      brandId: p.brand.id,
      categoryId: p.category.id,
      name: p.name,
      color: p.color,
      description: null,
      storePrice: p.price.store,
      storeSalePrice: p.price.storeSale,
      fee: p.price.fee,
      sellingPrice: p.price.selling,
      ecommercePrice: p.price.ecommerce,
      ecommerceUrl: null,
      status: p.status as ProductStatus,
      publishedAt: p.publishedAt,
      isFeatured: p.isFeatured,
      sourceUrl: null,
      adminNote: null,
      updatedAt: p.publishedAt ?? "2026-12-01T00:00:00Z",
      variants: ["37", "38", "39"].map((sizeLabel) => ({ sizeLabel, state: "in_stock" as const })),
      images: p.cover
        ? [{ id: `1${p.id.slice(1)}`, path: p.cover.path, alt: null, handNote: null, ring: null }]
        : [],
    };
  }
  const db = await createServerSupabase();
  const { data, error } = await db
    .from("products")
    .select(
      "*, product_variants(size_label, state, sort_order), product_images(id, storage_path, alt, hand_note, ring_x, ring_y, ring_w, ring_h, sort_order)",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const imgs = [
    ...(data.product_images as {
      id: string;
      storage_path: string;
      alt: string | null;
      hand_note: string | null;
      ring_x: number | null;
      ring_y: number | null;
      ring_w: number | null;
      ring_h: number | null;
      sort_order: number;
    }[]),
  ].sort((a, b) => a.sort_order - b.sort_order);
  const vars = [
    ...(data.product_variants as {
      size_label: string;
      state: "in_stock" | "limited" | "out";
      sort_order: number;
    }[]),
  ].sort((a, b) => a.sort_order - b.sort_order);
  return {
    id: data.id,
    slug: data.slug,
    brandId: data.brand_id,
    categoryId: data.category_id,
    name: data.name,
    color: data.color,
    description: data.description,
    storePrice: data.store_price,
    storeSalePrice: data.store_sale_price,
    fee: data.fee,
    sellingPrice: data.selling_price,
    ecommercePrice: data.ecommerce_price,
    ecommerceUrl: data.ecommerce_url,
    status: data.status,
    publishedAt: data.published_at,
    isFeatured: data.is_featured,
    sourceUrl: data.source_url,
    adminNote: data.admin_note,
    updatedAt: data.updated_at,
    variants: vars.map((v) => ({ sizeLabel: v.size_label, state: v.state })),
    images: imgs.map((i) => ({
      id: i.id,
      path: i.storage_path,
      alt: i.alt,
      handNote: i.hand_note,
      ring: i.ring_x === null ? null : { x: i.ring_x, y: i.ring_y!, w: i.ring_w!, h: i.ring_h! },
    })),
  };
}
