/** Aturan tayang bersama semua modul marketing (docs/MARKETING.md bagian 2). */
export interface Schedulable {
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
}

export type ScheduleStatus = "draft" | "scheduled" | "live" | "ended";

export function scheduleStatus(m: Schedulable, now: Date = new Date()): ScheduleStatus {
  if (!m.isActive) return "draft";
  const t = now.getTime();
  if (m.startsAt && new Date(m.startsAt).getTime() > t) return "scheduled";
  if (m.endsAt && new Date(m.endsAt).getTime() <= t) return "ended";
  return "live";
}

export function isLive(m: Schedulable, now: Date = new Date()): boolean {
  return scheduleStatus(m, now) === "live";
}

/** Urutan tampil: `sort_order` menaik, seri sama dari yang terbaru. */
export function bySortOrder<T extends { sortOrder: number; createdAt: string }>(
  a: T,
  b: T,
): number {
  return a.sortOrder - b.sortOrder || b.createdAt.localeCompare(a.createdAt);
}

/**
 * Tujuan tautan hanya di dalam situs atau https. Menolak `//host`, `javascript:`, `data:`,
 * dan karakter kontrol. Dipakai di skema admin dan saat merender.
 */
export function isSafeHref(href: string): boolean {
  if (/[\u0000-\u001f\u007f\s]/.test(href)) return false;
  if (href.startsWith("/")) return !href.startsWith("//") && !href.includes("\\");
  try {
    const u = new URL(href);
    return u.protocol === "https:" && u.hostname.length > 0 && !u.username && !u.password;
  } catch {
    return false;
  }
}
