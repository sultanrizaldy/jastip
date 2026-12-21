import { SEARCH_MIN_CHARS, normalizeQuery } from "../search";
import { catalogFiltersSchema } from "../schemas/filters";
import { listBrands } from "./taxonomy";
import { getShelf, listProducts, type ProductCardData } from "./products";

export interface SearchHit {
  id: string;
  slug: string;
  brand: string;
  name: string;
  color: string | null;
  price: number;
  strike: number | null;
  savePct: number | null;
  soldOut: boolean;
  image: { path: string; alt: string | null } | null;
}

export interface Suggestion {
  label: string;
  kind: "brand" | "product";
  href: string;
}

export interface SearchResult {
  q: string;
  suggestions: Suggestion[];
  products: SearchHit[];
  total: number;
}

export interface SearchEmpty {
  popular: Suggestion[];
  brands: Array<{ name: string; slug: string }>;
}

const MAX_SUGGESTIONS = 5;
const MAX_PRODUCTS = 4;

function toHit(p: ProductCardData): SearchHit {
  const strike =
    p.price.promoActive && p.price.selling > p.price.effective
      ? p.price.selling
      : p.price.ecommerce && p.price.ecommerce > p.price.effective
        ? p.price.ecommerce
        : null;
  return {
    id: p.id,
    slug: p.slug,
    brand: p.brand.name,
    name: p.name,
    color: p.color,
    price: p.price.effective,
    strike,
    savePct: p.price.savePct,
    soldOut: p.status === "sold_out",
    image: p.cover ? { path: p.cover.path, alt: p.cover.alt } : null,
  };
}

/** Hasil untuk overlay: saran (brand dan nama produk) dan sampai 4 produk teratas. */
export async function searchOverlay(raw: string): Promise<SearchResult> {
  const q = normalizeQuery(raw);
  if (q.length < SEARCH_MIN_CHARS) return { q, suggestions: [], products: [], total: 0 };

  const [page, brands] = await Promise.all([
    listProducts(catalogFiltersSchema.parse({ q, sort: "new" })),
    listBrands(),
  ]);

  const suggestions: Suggestion[] = [];
  const first = q.split(" ")[0] ?? q;
  for (const b of brands) {
    if (normalizeQuery(b.name).startsWith(first)) {
      suggestions.push({ label: b.name, kind: "brand", href: `/brand/${b.slug}` });
    }
  }
  for (const p of page.items) {
    if (suggestions.length >= MAX_SUGGESTIONS) break;
    const label = `${p.brand.name} ${p.name}`;
    if (!suggestions.some((s) => s.label === label)) {
      suggestions.push({ label, kind: "product", href: `/produk/${p.slug}` });
    }
  }

  return {
    q,
    suggestions: suggestions.slice(0, MAX_SUGGESTIONS),
    products: page.items.slice(0, MAX_PRODUCTS).map(toHit),
    total: page.total,
  };
}

/** Keadaan sebelum mengetik: pilihan minggu ini (produk unggulan) dan brand. */
export async function searchEmpty(): Promise<SearchEmpty> {
  const [shelf, brands] = await Promise.all([getShelf("featured", 5), listBrands()]);
  return {
    popular: shelf.map((p) => ({
      label: `${p.name}`,
      kind: "product" as const,
      href: `/produk/${p.slug}`,
    })),
    brands: [...brands]
      .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured))
      .slice(0, 4)
      .map((b) => ({ name: b.name, slug: b.slug })),
  };
}
