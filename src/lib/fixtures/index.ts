import { matchScore, matchesQuery } from "@/lib/search";
import { PAGE_SIZE, type CatalogFilters } from "@/lib/schemas/filters";
import type { PublicSettings } from "@/lib/queries/settings";
import type { Brand, Category } from "@/lib/queries/taxonomy";
import type { ProductCardData, ProductDetail, ProductPage } from "@/lib/queries/products";

/**
 * Data contoh untuk pengembangan dan uji e2e tanpa Supabase.
 * Aktif hanya bila `JASTIP_FIXTURES=1`; ditolak di produksi Vercel.
 * Nama dan harga hanya contoh bentuk data, bukan klaim.
 */
export function fixturesEnabled(): boolean {
  if (process.env.JASTIP_FIXTURES !== "1") return false;
  if (process.env.VERCEL_ENV === "production") {
    throw new Error("JASTIP_FIXTURES must not be enabled in production");
  }
  return true;
}

const BRANDS: Brand[] = [
  ["adidas", "Adidas", true],
  ["nike", "Nike", true],
  ["crocs", "Crocs", true],
  ["puma", "Puma", false],
  ["charles-keith", "Charles & Keith", true],
  ["skechers", "Skechers", false],
].map(([slug, name, isFeatured], i) => ({
  id: `00000000-0000-4000-8000-0000000b000${i + 1}`,
  name: name as string,
  slug: slug as string,
  logoPath: null,
  tenantNote: null,
  isFeatured: isFeatured as boolean,
}));

const CATEGORIES: Category[] = [
  ["sneakers", "Sneakers"],
  ["slippers", "Slippers"],
  ["bags", "Bags"],
].map(([slug, name], i) => ({
  id: `00000000-0000-4000-8000-0000000c000${i + 1}`,
  name: name as string,
  slug: slug as string,
  parentId: null,
  coverPath: `/dev/ph-${(i % 4) + 1}.svg`,
}));

const SEEDS: [string, string, string, number, number, number | null, boolean][] = [
  // [brand slug, name, color, store label price, discount %, ecommerce price, new]
  ["adidas", "Campus 00s", "Green", 1_700_000, 70, 1_800_000, true],
  ["nike", "Pegasus Trail 5 GTX", "Black, Beige", 2_199_000, 43, null, true],
  ["crocs", "Classic Clog", "Pink", 899_000, 50, 600_000, false],
  ["puma", "Speedcat OG", "Red", 1_699_000, 47, null, false],
  ["adidas", "Samba OG", "White", 1_800_000, 30, 2_000_000, true],
  ["nike", "Air Force 1 Low", "White", 1_549_000, 40, 1_700_000, false],
  ["skechers", "Uno Stand On Air", "Cream", 1_399_000, 50, 1_250_000, false],
  ["puma", "Palermo", "Blue", 1_399_000, 50, null, true],
  ["crocs", "Literide Slide", "Black", 699_000, 40, 520_000, false],
  ["adidas", "Adilette Shower", "Navy", 599_000, 30, null, false],
  ["nike", "Court Vision Low", "White, Pink", 1_299_000, 60, 1_150_000, true],
  ["skechers", "Arch Fit", "Gray", 1_499_000, 55, 1_350_000, false],
  ["charles-keith", "Quilted Chain Bag", "Blush", 1_299_000, 50, 1_100_000, true],
  ["charles-keith", "Mini Shoulder Bag", "Black", 999_000, 40, null, false],
  ["charles-keith", "Pleated Tote", "Butter", 1_199_000, 50, 1_000_000, false],
  ["charles-keith", "Ballet Flats", "Rose", 899_000, 60, 800_000, true],
];

const CATEGORY_OF: Record<string, string> = {
  "Quilted Chain Bag": "bags",
  "Mini Shoulder Bag": "bags",
  "Pleated Tote": "bags",
  "Classic Clog": "slippers",
  "Literide Slide": "slippers",
  "Adilette Shower": "slippers",
};

const FEE = 100_000;

function buildProduct(i: number): ProductCardData {
  const [brandSlug, name, color, label, disc, ec, isNew] = SEEDS[i]!;
  const brand = BRANDS.find((b) => b.slug === brandSlug)!;
  const cat = CATEGORIES.find((c) => c.slug === (CATEGORY_OF[name] ?? "sneakers"))!;
  const afterDisc = Math.round((label * (100 - disc)) / 100 / 1000) * 1000;
  const selling = afterDisc + FEE;
  const soldOut = i === 2;
  const noPhoto = i === 3;
  return {
    id: `00000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
    slug: `${brandSlug}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`.replace(/-$/, ""),
    name,
    color,
    brand: { id: brand.id, name: brand.name, slug: brand.slug },
    category: { id: cat.id, name: cat.name, slug: cat.slug },
    price: {
      selling,
      effective: selling,
      promoActive: false,
      promoEndsAt: null,
      store: label,
      storeSale: afterDisc,
      fee: FEE,
      discountPct: disc,
      ecommerce: ec,
      savePct: ec && ec > selling ? Math.round((1 - selling / ec) * 100) : null,
    },
    status: soldOut ? "sold_out" : "available",
    isNew,
    isFeatured: i % 3 === 0,
    badges: isNew ? ["new"] : [],
    cover: noPhoto ? null : { path: `/dev/ph-${(i % 4) + 1}.svg`, blur: null, alt: null },
    imageCount: noPhoto ? 0 : 3,
    publishedAt: new Date(Date.UTC(2026, 11, 18 - i)).toISOString(),
  };
}

export const fixtureCatalog: ProductCardData[] = SEEDS.map((_, i) => buildProduct(i));
export const fixtureBrands = BRANDS;
export const fixtureCategories = CATEGORIES;

export const fixtureSettings: PublicSettings = {
  store: {
    name: "Jastip Premium",
    address: "Jakarta Premium Outlet, Alam Sutera, Tangerang Selatan",
    maps_url: null,
    hours: "Contoh: Sen–Min, 10.00–21.00",
  },
  whatsapp: {
    number: "6285121804117",
    channel_url: null,
    greeting: "Halo Jastip Premium, aku mau titip barang:",
  },
  social: { instagram: "handle.kamu", tiktok: "handle.kamu", is_placeholder: true },
  trustPoints: [
    { title: "Dari JPO", subtitle: "Dibeli langsung di outlet" },
    { title: "Cek stok dulu", subtitle: "Bayar setelah stok pasti" },
    { title: "Order via WA", subtitle: "Tanpa akun, tanpa ribet" },
    { title: "Chat langsung admin", subtitle: "Tanya ukuran dan warna" },
  ],
  cart: {
    fee_note: "Jastip fee sudah termasuk di harga.",
    estimate_disclaimer: "Estimasi. Total final dikonfirmasi admin setelah stok pasti.",
  },
};

const visible = (p: ProductCardData) => p.status === "available" || p.status === "sold_out";

export function fixtureList(f: CatalogFilters): ProductPage {
  let items = fixtureCatalog.filter(visible);
  if (f.q) {
    const q = f.q;
    items = items
      .filter((p) => matchesQuery(`${p.brand.name} ${p.name} ${p.color ?? ""}`, q, p.name))
      .sort(
        (x, y) =>
          matchScore(`${y.brand.name} ${y.name} ${y.color ?? ""}`, q, y.name) -
          matchScore(`${x.brand.name} ${x.name} ${x.color ?? ""}`, q, x.name),
      );
  }
  if (f.brand?.length) items = items.filter((p) => f.brand!.includes(p.brand.slug));
  if (f.category?.length) items = items.filter((p) => f.category!.includes(p.category.slug));
  // Fixture detail menjual ukuran 36-39 (40 habis) untuk semua barang selain tas.
  if (f.size?.length)
    items = items.filter(
      (p) =>
        p.category.slug !== "bags" && f.size!.some((s) => ["36", "37", "38", "39"].includes(s)),
    );
  if (f.min !== undefined) items = items.filter((p) => p.price.effective >= f.min!);
  if (f.max !== undefined) items = items.filter((p) => p.price.effective <= f.max!);
  const by = {
    new: (a: ProductCardData, b: ProductCardData) =>
      (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""),
    price_asc: (a: ProductCardData, b: ProductCardData) => a.price.effective - b.price.effective,
    price_desc: (a: ProductCardData, b: ProductCardData) => b.price.effective - a.price.effective,
    save: (a: ProductCardData, b: ProductCardData) =>
      (b.price.savePct ?? -1) - (a.price.savePct ?? -1),
  }[f.sort];
  // Dengan kata kunci, urutan relevansi dari penyaringan dipertahankan (sama dengan search_products).
  if (!f.q) items = [...items].sort(by);
  const total = items.length;
  const start = (f.page - 1) * PAGE_SIZE;
  return {
    items: items.slice(start, start + PAGE_SIZE),
    total,
    page: f.page,
    pageCount: Math.ceil(total / PAGE_SIZE),
  };
}

export function fixtureDetail(slug: string): ProductDetail | null {
  const p = fixtureCatalog.find((x) => x.slug === slug && visible(x));
  if (!p) return null;
  return {
    ...p,
    description: null,
    ecommerceUrl: p.price.ecommerce ? "https://example.com/contoh" : null,
    ecommerceCheckedAt: p.price.ecommerce ? "2026-12-15T00:00:00Z" : null,
    images: p.cover
      ? [1, 2, 3].map((n) => ({
          id: `${p.id}-${n}`,
          path: `/dev/ph-${((n + Number(p.id.slice(-2))) % 4) + 1}.svg`,
          width: 800,
          height: 1000,
          blur: null,
          alt: `${p.brand.name} ${p.name}, foto ${n}`,
          ring: n === 1 ? { x: 20, y: 30, w: 50, h: 28 } : null,
          handNote: n === 1 ? "Warna cantik banget" : null,
        }))
      : [],
    variants: ["36", "37", "38", "39", "40"].map((size, k) => ({
      id: `${p.id}-v${k}`,
      size,
      state: k === 4 ? ("out" as const) : k === 3 ? ("limited" as const) : ("in_stock" as const),
    })),
    tags: p.isNew ? [{ name: "New", slug: "new" }] : [],
    updatedAt: p.publishedAt ?? "2026-12-18T00:00:00Z",
  };
}

/** Baris admin contoh: katalog publik ditambah beberapa draf (tanpa foto, tanpa pembanding). */
export function fixtureAdminRows(): import("@/lib/admin/products").AdminProductRow[] {
  const published = fixtureCatalog.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    color: p.color,
    brand: p.brand.name,
    category: p.category.name,
    status: p.status as import("@/lib/schemas/admin-filters").ProductStatus,
    sellingPrice: p.price.selling,
    savePct: p.price.savePct,
    ecommercePrice: p.price.ecommerce,
    publishedAt: p.publishedAt,
    updatedAt: p.publishedAt ?? "2026-12-01T00:00:00Z",
    coverPath: p.cover?.path ?? null,
    imageCount: p.imageCount,
  }));
  const drafts = ["Contoh draf A", "Contoh draf B"].map((name, i) => ({
    id: `00000000-0000-4000-8000-9000000000${i}0`,
    slug: `contoh-draf-${i}`,
    name,
    color: null,
    brand: "Nike",
    category: "Sneakers",
    status: "draft" as const,
    sellingPrice: 899_000 + i * 100_000,
    savePct: null,
    ecommercePrice: null,
    publishedAt: null,
    updatedAt: `2026-12-${19 + i}T08:00:00Z`,
    coverPath: null,
    imageCount: 0,
  }));
  return [...published, ...drafts];
}
