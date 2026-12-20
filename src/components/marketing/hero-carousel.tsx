"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useReducedMotion } from "@/lib/use-reduced-motion";

export interface CarouselSlide {
  id: string;
  tab: string;
  /** Slide sudah dirender di server; carousel hanya mengatur tampil dan sembunyi. */
  node: ReactNode;
}

const AUTO_MS = 6000;

/**
 * Panggung hero (MARKETING 3.2). Semua slide menumpuk di satu sel grid supaya tinggi tidak melompat.
 * Otomatis tiap 6 dtk dengan bar progres, berhenti saat hover, fokus, atau setelah pengguna bergerak sendiri,
 * dan tidak otomatis sama sekali bila reduced motion.
 */
export function HeroCarousel({ slides }: { slides: CarouselSlide[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [userMoved, setUserMoved] = useState(false);
  const reduced = useReducedMotion();
  const [progressKey, setProgressKey] = useState(0);
  const start = useRef<{ x: number; y: number } | null>(null);
  const count = slides.length;

  const go = useCallback(
    (to: number, byUser: boolean) => {
      setActive(((to % count) + count) % count);
      setProgressKey((k) => k + 1);
      if (byUser) setUserMoved(true);
    },
    [count],
  );

  const auto = count > 1 && !paused && !userMoved && !reduced;
  useEffect(() => {
    if (!auto) return;
    const id = window.setTimeout(() => go(active + 1, false), AUTO_MS);
    return () => window.clearTimeout(id);
  }, [auto, active, go, progressKey]);

  if (count === 0) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Kampanye"
      className="relative overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onPointerDown={(e) => {
        if (e.pointerType === "touch") start.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={(e) => {
        const s = start.current;
        start.current = null;
        if (!s || count < 2) return;
        const dx = e.clientX - s.x;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(e.clientY - s.y) * 1.5)
          go(active + (dx < 0 ? 1 : -1), true);
      }}
    >
      <div className="grid [&>*]:col-start-1 [&>*]:row-start-1" style={{ touchAction: "pan-y" }}>
        {slides.map((s, i) => (
          <div
            key={s.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} dari ${count}`}
            aria-hidden={i !== active}
            inert={i !== active}
            className={cn(
              "transition-opacity duration-[var(--dur-hero)] ease-[var(--ease-out)]",
              i === active ? "opacity-100" : "pointer-events-none opacity-0",
            )}
          >
            {s.node}
          </div>
        ))}
      </div>

      {count > 1 ? (
        <div className="absolute inset-x-0 bottom-0 z-10">
          <div className="mx-auto flex max-w-[1440px] items-center gap-2 px-[var(--gutter)] pb-4 md:pb-6">
            <ol className="no-scrollbar flex min-w-0 flex-1 gap-2 overflow-x-auto md:gap-3">
              {slides.map((s, i) => (
                <li key={s.id} className="min-w-[56px] flex-1 md:max-w-[168px]">
                  <button
                    type="button"
                    onClick={() => go(i, true)}
                    aria-current={i === active}
                    className="group relative flex min-h-11 w-full flex-col justify-end gap-1.5 text-left"
                  >
                    <span className="relative block h-[3px] overflow-hidden rounded-full bg-current/25">
                      <span
                        key={i === active ? progressKey : "idle"}
                        className={cn(
                          "absolute inset-y-0 left-0 block rounded-full bg-current",
                          i < active || (i === active && !auto) ? "w-full" : "w-0",
                          i === active && auto && "animate-[progress_6s_linear_forwards]",
                        )}
                      />
                    </span>
                    <span
                      className={cn(
                        "sr-only text-[11px] font-bold tracking-[0.1em] uppercase md:not-sr-only md:block",
                        i === active ? "opacity-100" : "opacity-85 group-hover:opacity-100",
                      )}
                    >
                      {String(i + 1).padStart(2, "0")} · {s.tab}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <div className="flex shrink-0 gap-2">
              {(
                [
                  ["Slide sebelumnya", -1, "‹"],
                  ["Slide berikutnya", 1, "›"],
                ] as const
              ).map(([label, d, glyph]) => (
                <button
                  key={label}
                  type="button"
                  aria-label={label}
                  onClick={() => go(active + d, true)}
                  className="grid size-11 place-items-center rounded-full border border-current/40 text-[22px] leading-none transition-colors hover:bg-white/30"
                >
                  <span aria-hidden="true">{glyph}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
