import { unstable_cache } from "next/cache";

/** Tag cache (docs/ARCHITECTURE.md 7.1). Mutasi admin memanggil revalidateTag dengan tag yang sama. */
export const TAGS = {
  products: "products",
  product: (id: string) => `product:${id}`,
  taxonomy: "taxonomy",
  settings: "settings",
  marketing: "marketing",
} as const;

/** Membungkus pembacaan publik dengan cache bertag. `revalidate` dalam detik. */
export function cached<Args extends unknown[], R>(
  fn: (...args: Args) => Promise<R>,
  keyParts: string[],
  options: { tags: string[]; revalidate: number },
): (...args: Args) => Promise<R> {
  return unstable_cache(fn, keyParts, options);
}
