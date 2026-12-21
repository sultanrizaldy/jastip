/** Satu baris barang dari pesanan yang masih harus dibeli di JPO. */
export interface ShoppingLine {
  brand: string;
  name: string;
  color: string | null;
  size: string | null;
  qty: number;
}

export interface ShoppingModel {
  /** "Campus 00s · Green" */
  label: string;
  /** Ukuran urut naik, mis. ["40", "41"]. Kosong bila barang tanpa ukuran. */
  sizes: string[];
  qty: number;
}

export interface ShoppingGroup {
  brand: string;
  models: ShoppingModel[];
  qty: number;
}

const bySize = (a: string, b: string) => {
  const na = Number(a);
  const nb = Number(b);
  return Number.isNaN(na) || Number.isNaN(nb) ? a.localeCompare(b) : na - nb;
};

/**
 * Daftar belanja gabungan per batch (ORDERS 8): dikelompokkan per brand lalu per model,
 * jumlah dijumlahkan, ukuran dikumpulkan tanpa duplikat. Urutan brand dan model alfabet
 * supaya daftar yang sama selalu tercetak sama.
 */
export function buildShoppingList(lines: readonly ShoppingLine[]): ShoppingGroup[] {
  const brands = new Map<string, Map<string, { sizes: Set<string>; qty: number }>>();
  for (const l of lines) {
    if (l.qty <= 0) continue;
    const models = brands.get(l.brand) ?? new Map();
    const label = l.color ? `${l.name} · ${l.color}` : l.name;
    const m = models.get(label) ?? { sizes: new Set<string>(), qty: 0 };
    if (l.size) m.sizes.add(l.size);
    m.qty += l.qty;
    models.set(label, m);
    brands.set(l.brand, models);
  }
  return [...brands.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([brand, models]) => {
      const list = [...models.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([label, m]) => ({ label, sizes: [...m.sizes].sort(bySize), qty: m.qty }));
      return { brand, models: list, qty: list.reduce((s, m) => s + m.qty, 0) };
    });
}
