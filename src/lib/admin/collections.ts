import "server-only";
import { fixturesEnabled } from "@/lib/fixtures";
import { fixtureCollections, fixtureManualIds } from "@/lib/fixtures/collections";
import { scheduleStatus, type ScheduleStatus } from "@/lib/marketing/schedule";
import { createServerSupabase } from "@/lib/supabase/server";
import type { CollectionRule } from "@/lib/queries/collections";

export interface AdminCollection {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  kind: "manual" | "smart";
  rule: CollectionRule;
  productIds: string[];
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  sortOrder: number;
  seoTitle: string | null;
  seoDescription: string | null;
  status: ScheduleStatus;
}

/** Semua koleksi, termasuk draf dan yang sudah berakhir (admin boleh melihat semuanya lewat RLS). */
export async function listAdminCollections(): Promise<AdminCollection[]> {
  if (fixturesEnabled()) {
    return fixtureCollections().map((c) => ({
      id: c.id,
      slug: c.slug,
      title: c.title,
      subtitle: c.subtitle,
      kind: c.kind,
      rule: c.rule ?? {},
      productIds: c.kind === "manual" ? fixtureManualIds() : [],
      startsAt: c.startsAt,
      endsAt: c.endsAt,
      isActive: true,
      sortOrder: c.sortOrder,
      seoTitle: c.seoTitle,
      seoDescription: c.seoDescription,
      status: scheduleStatus({ isActive: true, startsAt: c.startsAt, endsAt: c.endsAt }),
    }));
  }
  const db = await createServerSupabase();
  const [cols, members] = await Promise.all([
    db
      .from("collections")
      .select(
        "id,slug,title,subtitle,kind,rule,starts_at,ends_at,is_active,sort_order,seo_title,seo_description",
      )
      .order("sort_order")
      .order("created_at", { ascending: false }),
    db
      .from("collection_products")
      .select("collection_id,product_id,sort_order")
      .order("sort_order"),
  ]);
  if (cols.error) throw cols.error;
  if (members.error) throw members.error;
  const byCol = new Map<string, string[]>();
  for (const m of members.data ?? [])
    byCol.set(m.collection_id, [...(byCol.get(m.collection_id) ?? []), m.product_id]);
  return (cols.data ?? []).map((c) => ({
    id: c.id,
    slug: c.slug,
    title: c.title,
    subtitle: c.subtitle,
    kind: c.kind,
    rule: (c.rule ?? {}) as CollectionRule,
    productIds: byCol.get(c.id) ?? [],
    startsAt: c.starts_at,
    endsAt: c.ends_at,
    isActive: c.is_active,
    sortOrder: c.sort_order,
    seoTitle: c.seo_title,
    seoDescription: c.seo_description,
    status: scheduleStatus({ isActive: c.is_active, startsAt: c.starts_at, endsAt: c.ends_at }),
  }));
}
