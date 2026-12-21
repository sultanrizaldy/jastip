/** Penanda ring disimpan per mil (0–1000) dari lebar dan tinggi foto, supaya pas di semua ukuran (MARKETING 3.9). */
export interface RingBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const RING_MIN = 40;

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Membuat kotak dari dua titik seret (per mil), dari sudut mana pun. */
export function boxFromDrag(a: { x: number; y: number }, b: { x: number; y: number }): RingBox {
  return clampBox({
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x),
    h: Math.abs(a.y - b.y),
  });
}

/** Membulatkan, menjaga ukuran minimal, dan memastikan kotak tidak keluar dari foto. */
export function clampBox(box: RingBox): RingBox {
  const w = clamp(Math.round(box.w), RING_MIN, 1000);
  const h = clamp(Math.round(box.h), RING_MIN, 1000);
  return {
    w,
    h,
    x: clamp(Math.round(box.x), 0, 1000 - w),
    y: clamp(Math.round(box.y), 0, 1000 - h),
  };
}

/** Titik pointer ke per mil di dalam elemen foto. */
export function pointToPerMille(
  p: { clientX: number; clientY: number },
  rect: { left: number; top: number; width: number; height: number },
): { x: number; y: number } {
  return {
    x: clamp(((p.clientX - rect.left) / rect.width) * 1000, 0, 1000),
    y: clamp(((p.clientY - rect.top) / rect.height) * 1000, 0, 1000),
  };
}

/** Kotak per mil ke persen, satuan yang dipakai komponen Ring dan halaman publik. */
export function perMilleToPercent(box: RingBox): RingBox {
  return { x: box.x / 10, y: box.y / 10, w: box.w / 10, h: box.h / 10 };
}
