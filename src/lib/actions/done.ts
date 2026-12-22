import "server-only";
import { refresh } from "next/cache";

/**
 * Akhir dari aksi admin yang berhasil. `refresh()` membuat halaman yang sedang dibuka ikut dirender ulang
 * di jawaban aksi yang sama, jadi klien tidak perlu `router.refresh()` (perjalanan kedua ke server dan
 * ke basis data) sebelum perubahan terlihat.
 */
export function done(): { ok: true } {
  refresh();
  return { ok: true };
}

/** Sama seperti `done`, untuk aksi yang mengembalikan data. */
export function doneWith<T>(data: T): { ok: true; data: T } {
  refresh();
  return { ok: true, data };
}
