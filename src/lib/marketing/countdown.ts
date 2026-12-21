export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  done: boolean;
}

/** Sisa waktu ke `to`. Tidak pernah negatif. */
export function countdownParts(to: string | number | Date, now: number): CountdownParts {
  const ms = Math.max(0, new Date(to).getTime() - now);
  const s = Math.floor(ms / 1000);
  return {
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
    done: ms === 0,
  };
}

/** "2h 14m" untuk bar sempit, "1d 3h" bila lebih dari sehari, "Tutup" bila habis. */
export function countdownShort(p: CountdownParts): string {
  if (p.done) return "Tutup";
  if (p.days > 0) return `${p.days}d ${p.hours}h`;
  if (p.hours > 0) return `${p.hours}h ${p.minutes}m`;
  return `${p.minutes}m ${String(p.seconds).padStart(2, "0")}s`;
}
