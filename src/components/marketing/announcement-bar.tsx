"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import type { Announcement } from "@/lib/marketing/types";
import { CountdownInline } from "./countdown";

const STYLES: Record<Announcement["style"], string> = {
  ink: "bg-ink text-white",
  rasp: "bg-rasp text-white",
  butter: "bg-butter text-ink",
  blush: "bg-blush text-ink",
};

const keyOf = (a: Announcement) => `jp.ann.${a.id}.${a.updatedAt}`;
const ROTATE_MS = 6000;

const dismissedListeners = new Set<() => void>();
const subscribeDismissed = (cb: () => void) => {
  dismissedListeners.add(cb);
  return () => dismissedListeners.delete(cb);
};
/** Id yang sudah ditutup, sebagai string datar supaya snapshot stabil. localStorage bisa diblokir in-app browser. */
function readDismissed(items: Announcement[]): string {
  const ids: string[] = [];
  for (const a of items) {
    try {
      if (a.dismissible && localStorage.getItem(keyOf(a))) ids.push(a.id);
    } catch {
      /* diabaikan */
    }
  }
  return ids.join(",");
}

/**
 * Bar di atas situs (MARKETING 3.1). Maks 3, bergulir tiap 6 dtk, berhenti saat hover atau fokus,
 * tanpa gerak otomatis bila reduced motion. Penutupan disimpan per `id + updatedAt`.
 */
export function AnnouncementBar({ items }: { items: Announcement[] }) {
  const dismissedKey = useSyncExternalStore(
    subscribeDismissed,
    () => readDismissed(items),
    () => "",
  );
  const dismissed = new Set(dismissedKey ? dismissedKey.split(",") : []);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotion();

  const visible = items.filter((a) => !dismissed.has(a.id));
  const count = visible.length;
  const current = visible[index % Math.max(count, 1)];

  useEffect(() => {
    if (count < 2 || paused || reduced) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), ROTATE_MS);
    return () => window.clearInterval(id);
  }, [count, paused, reduced]);

  if (!current) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(keyOf(current), "1");
    } catch {
      /* diabaikan: tertutup untuk sesi ini saja */
    }
    dismissedListeners.forEach((l) => l());
    setIndex(0);
  };

  return (
    <aside
      aria-label="Pengumuman"
      className={cn("relative", STYLES[current.style])}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="mx-auto flex h-11 max-w-[1440px] items-center justify-center gap-3 px-12 text-[12px] md:text-[13px]">
        <p
          key={current.id}
          className="animate-[fade-in_var(--dur-base)_var(--ease-out)] truncate font-semibold motion-reduce:animate-none"
          aria-live={count > 1 ? "off" : undefined}
        >
          {current.text}
          {current.countdownTo ? (
            <>
              <span className="mx-2 opacity-50" aria-hidden="true">
                ·
              </span>
              <CountdownInline to={current.countdownTo} />
            </>
          ) : null}
        </p>
        {current.linkHref && current.linkLabel ? (
          <Link
            href={current.linkHref}
            data-track="banner_click"
            data-track-module="announcement"
            data-track-id={current.id}
            className="inline-flex min-h-11 shrink-0 items-center text-[11px] font-bold tracking-[0.1em] uppercase underline underline-offset-4"
          >
            {current.linkLabel}
          </Link>
        ) : null}
        {count > 1 ? (
          <span className="hidden text-[11px] tabular-nums opacity-70 sm:inline" aria-hidden="true">
            {(index % count) + 1} / {count}
          </span>
        ) : null}
      </div>
      {current.dismissible ? (
        <button
          type="button"
          onClick={dismiss}
          aria-label="Tutup pengumuman"
          className="absolute top-0 right-0 grid size-11 place-items-center text-[18px] leading-none"
        >
          <span aria-hidden="true">×</span>
        </button>
      ) : null}
    </aside>
  );
}
