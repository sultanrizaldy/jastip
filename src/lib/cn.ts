type ClassValue = string | false | null | undefined;

/** Menggabungkan nama class, mengabaikan nilai kosong. */
export function cn(...values: ClassValue[]): string {
  return values.filter(Boolean).join(" ");
}
