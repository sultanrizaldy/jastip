"use client";

import { useEffect, useState } from "react";
import { countdownParts, countdownShort } from "@/lib/marketing/countdown";
import { cn } from "@/lib/cn";

/** Waktu sekarang di klien, null sampai hidrasi selesai supaya markup server dan klien sama. */
function useNow(active: boolean, intervalMs = 1000): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!active) return;
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, intervalMs);
    return () => window.clearInterval(id);
  }, [active, intervalMs]);
  return now;
}

/** Teks pendek untuk announcement bar: "2h 14m". Tidak dibacakan tiap detik. */
export function CountdownInline({ to, className }: { to: string; className?: string }) {
  const now = useNow(true);
  return (
    <span className={cn("font-bold tabular-nums", className)} suppressHydrationWarning>
      {now === null ? "…" : countdownShort(countdownParts(to, now))}
    </span>
  );
}

/** Empat kotak Days / Hours / Min / Sec (DESIGN 4.7). Pembaca layar mendapat satu kalimat, bukan tiap detik. */
export function CountdownBoxes({ to, className }: { to: string; className?: string }) {
  const now = useNow(true);
  const p = now === null ? null : countdownParts(to, now);
  const cells: [string, number | null][] = [
    ["Days", p?.days ?? null],
    ["Hours", p?.hours ?? null],
    ["Min", p?.minutes ?? null],
    ["Sec", p?.seconds ?? null],
  ];
  return (
    <div className={cn("flex gap-2 md:gap-3", className)}>
      <p className="sr-only">
        {p === null
          ? "Hitung mundur dimuat"
          : p.done
            ? "Batch sudah ditutup"
            : `Batch ditutup dalam ${p.days} hari ${p.hours} jam ${p.minutes} menit`}
      </p>
      {cells.map(([label, v]) => (
        <div
          key={label}
          aria-hidden="true"
          className="min-w-[62px] border-t border-white/60 pt-2 text-center md:min-w-[84px]"
        >
          <div className="font-display text-[34px] leading-none font-semibold tabular-nums md:text-[44px]">
            {v === null ? "--" : String(v).padStart(2, "0")}
          </div>
          <div className="mt-1 text-[10px] font-bold tracking-[0.14em] uppercase">{label}</div>
        </div>
      ))}
    </div>
  );
}
