import "server-only";
import { fixtureBrands, fixtureCategories, fixturesEnabled } from "@/lib/fixtures";
import { createServerSupabase } from "@/lib/supabase/server";
import type { TaxonomyKind } from "@/lib/schemas/taxonomy";

export interface TaxonomyRow {
  id: string;
  name: string;
  slug: string;
  /** Jumlah produk yang memakai item ini; menentukan apakah boleh dihapus. */
  usage: number;
  /** Brand: sorotan. Kategori: nama induk. Tag: jenis. */
  extra: string | null;
  isFeatured?: boolean;
  parentId?: string | null;
  tenantNote?: string | null;
  description?: string | null;
  tagKind?: string;
}

/** Daftar brand, kategori, atau tag untuk admin, lengkap dengan pemakaiannya. */
export async function listTaxonomy(kind: TaxonomyKind): Promise<TaxonomyRow[]> {
  if (fixturesEnabled()) {
    if (kind === "brand")
      return fixtureBrands.map((b, i) => ({
        id: b.id,
        name: b.name,
        slug: b.slug,
        usage: 2 + (i % 3),
        extra: b.isFeatured ? "Sorotan" : null,
        isFeatured: b.isFeatured,
        tenantNote: b.tenantNote,
      }));
    if (kind === "kategori")
      return fixtureCategories.map((c, i) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        usage: 1 + (i % 4),
        extra: null,
        parentId: c.parentId,
      }));
    return [];
  }

  const db = await createServerSupabase();
  if (kind === "brand") {
    const { data, error } = await db
      .from("brands")
      .select("id, name, slug, is_featured, tenant_note, description, products(count)")
      .order("sort_order")
      .order("name");
    if (error) throw error;
    return (data ?? []).map((b) => ({
      id: b.id,
      name: b.name,
      slug: b.slug,
      usage: (b.products as unknown as { count: number }[])[0]?.count ?? 0,
      extra: b.is_featured ? "Sorotan" : null,
      isFeatured: b.is_featured,
      tenantNote: b.tenant_note,
      description: b.description,
    }));
  }
  if (kind === "kategori") {
    const { data, error } = await db
      .from("categories")
      .select("id, name, slug, parent_id, description, products(count)")
      .order("sort_order")
      .order("name");
    if (error) throw error;
    const names = new Map((data ?? []).map((c) => [c.id, c.name]));
    return (data ?? []).map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      usage: (c.products as unknown as { count: number }[])[0]?.count ?? 0,
      extra: c.parent_id ? (names.get(c.parent_id) ?? null) : null,
      parentId: c.parent_id,
      description: c.description,
    }));
  }
  const { data, error } = await db
    .from("tags")
    .select("id, name, slug, kind, product_tags(count)")
    .order("name");
  if (error) throw error;
  return (data ?? []).map((t) => ({
    id: t.id,
    name: t.name,
    slug: t.slug,
    usage: (t.product_tags as unknown as { count: number }[])[0]?.count ?? 0,
    extra: t.kind,
    tagKind: t.kind,
  }));
}
