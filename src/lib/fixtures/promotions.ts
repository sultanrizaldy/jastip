import type { Promotion } from "../promotions";

/**
 * Contoh promosi untuk mode fixtures. Sengaja tidak ada yang tayang, supaya harga di data contoh dan
 * di tes tetap stabil. Satu contoh nonaktif cukup untuk menunjukkan layar admin.
 */
export const fixturePromotions: Promotion[] = [
  {
    id: "00000000-0000-4000-8000-0000000000a1",
    name: "Contoh: Weekend sale 10%",
    kind: "price_percent_off",
    value: 10,
    scope: "all",
    scopeIds: [],
    priority: 100,
    stackable: false,
    startsAt: null,
    endsAt: null,
    isActive: false,
  },
];
