import type { MetadataRoute } from "next";
import { listCollections } from "@/lib/queries/collections";
import { listProducts } from "@/lib/queries/products";
import { listStaticPages } from "@/lib/queries/pages";
import { listBrands } from "@/lib/queries/taxonomy";
import { parseCatalogFilters } from "@/lib/schemas/filters";

const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const first = await listProducts(parseCatalogFilters({}));
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, first.pageCount - 1) }, (_, i) =>
      listProducts({ ...parseCatalogFilters({}), page: i + 2 }),
    ),
  );
  const [brands, collections, pages] = await Promise.all([
    listBrands(),
    listCollections(),
    listStaticPages(),
  ]);
  const products = [first, ...rest].flatMap((p) => p.items).filter((p) => p.status === "available");
  return [
    { url: site, changeFrequency: "daily", priority: 1 },
    { url: `${site}/katalog`, changeFrequency: "daily", priority: 0.8 },
    { url: `${site}/faq`, changeFrequency: "monthly" as const, priority: 0.4 },
    ...pages.map((p) => ({
      url: `${site}/${p.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.4,
    })),
    ...brands.map((b) => ({
      url: `${site}/brand/${b.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
    ...collections.map((c) => ({
      url: `${site}/koleksi/${c.slug}`,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    ...products.map((p) => ({
      url: `${site}/produk/${p.slug}`,
      lastModified: p.publishedAt ?? undefined,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
