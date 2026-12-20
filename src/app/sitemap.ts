import type { MetadataRoute } from "next";
import { listProducts } from "@/lib/queries/products";
import { parseCatalogFilters } from "@/lib/schemas/filters";

const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const first = await listProducts(parseCatalogFilters({}));
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, first.pageCount - 1) }, (_, i) =>
      listProducts({ ...parseCatalogFilters({}), page: i + 2 }),
    ),
  );
  const products = [first, ...rest].flatMap((p) => p.items).filter((p) => p.status === "available");
  return [
    { url: site, changeFrequency: "daily", priority: 1 },
    { url: `${site}/katalog`, changeFrequency: "daily", priority: 0.8 },
    ...products.map((p) => ({
      url: `${site}/produk/${p.slug}`,
      lastModified: p.publishedAt ?? undefined,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
