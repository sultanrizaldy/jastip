"use client";

import Link from "next/link";
import { useCallback, useSyncExternalStore, type ReactNode } from "react";

const keyOf = (id: string, version: number) => `jp.hl.${id}.${version}`;
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

function readSeen(key: string): boolean {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

/**
 * Lingkaran highlight gaya story. Cincin raspberry = belum dilihat, abu = sudah dilihat.
 * Status disimpan di localStorage per `id + version` (tanpa server, tanpa data pribadi).
 * Server selalu merender "belum dilihat" supaya markup hidrasi sama.
 */
export function HighlightRing({
  id,
  version,
  href,
  label,
  badge,
  children,
}: {
  id: string;
  version: number;
  href: string;
  label: string;
  badge: string | null;
  children: ReactNode;
}) {
  const key = keyOf(id, version);
  const seen = useSyncExternalStore(
    subscribe,
    () => readSeen(key),
    () => false,
  );
  const markSeen = useCallback(() => {
    try {
      localStorage.setItem(key, "1");
    } catch {
      /* diabaikan */
    }
    listeners.forEach((l) => l());
  }, [key]);

  return (
    <Link
      href={href}
      onClick={markSeen}
      data-track="banner_click"
      data-track-module="highlight"
      data-track-id={id}
      className="group relative flex w-[76px] flex-col items-center gap-2 md:w-[96px]"
    >
      <span
        className={`relative grid size-[72px] place-items-center rounded-full border-2 p-[3px] transition-[transform,border-color] duration-[var(--dur-base)] group-hover:-translate-y-1 motion-reduce:transform-none md:size-[92px] ${
          seen ? "border-line-strong" : "border-rasp"
        }`}
      >
        <span className="bg-bone relative block size-full overflow-hidden rounded-full">
          {children}
        </span>
        {badge ? (
          <span className="bg-rasp absolute -right-1 -bottom-1 rounded-full px-2 py-0.5 text-[10px] font-bold text-white">
            {badge}
          </span>
        ) : null}
      </span>
      <span className="text-center text-[12px] leading-tight font-semibold">
        {label}
        {seen ? null : <span className="sr-only">, baru</span>}
      </span>
    </Link>
  );
}
