import { z } from "zod";
import { createPublicClient } from "../supabase/public";
import { fixtureBrands, fixtureCategories, fixturesEnabled } from "../fixtures";
import { TAGS, cached } from "./cache";

const brandSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  slug: z.string(),
  logo_path: z.string().nullable(),
  tenant_note: z.string().nullable(),
  is_featured: z.boolean(),
});
const categorySchema = z.object({
  id: z.uuid(),
  name: z.string(),
  slug: z.string(),
  parent_id: z.uuid().nullable(),
  cover_path: z.string().nullable(),
});

export interface Brand {
  id: string;
  name: string;
  slug: string;
  logoPath: string | null;
  tenantNote: string | null;
  isFeatured: boolean;
}
export interface Category {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  coverPath: string | null;
}

async function listBrandsUncached(): Promise<Brand[]> {
  const { data, error } = await createPublicClient()
    .from("brands")
    .select("*")
    .order("sort_order")
    .order("name");
  if (error) throw error;
  return z
    .array(brandSchema)
    .parse(data ?? [])
    .map((b) => ({
      id: b.id,
      name: b.name,
      slug: b.slug,
      logoPath: b.logo_path,
      tenantNote: b.tenant_note,
      isFeatured: b.is_featured,
    }));
}

async function listCategoriesUncached(): Promise<Category[]> {
  const { data, error } = await createPublicClient()
    .from("categories")
    .select("*")
    .order("sort_order")
    .order("name");
  if (error) throw error;
  return z
    .array(categorySchema)
    .parse(data ?? [])
    .map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      parentId: c.parent_id,
      coverPath: c.cover_path,
    }));
}

const listBrandsCached = cached(listBrandsUncached, ["brands"], {
  tags: [TAGS.taxonomy],
  revalidate: 300,
});
export const listBrands = (): Promise<Brand[]> =>
  fixturesEnabled() ? Promise.resolve(fixtureBrands) : listBrandsCached();
const listCategoriesCached = cached(listCategoriesUncached, ["categories"], {
  tags: [TAGS.taxonomy],
  revalidate: 300,
});
export const listCategories = (): Promise<Category[]> =>
  fixturesEnabled() ? Promise.resolve(fixtureCategories) : listCategoriesCached();
