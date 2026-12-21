"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { track, type ClientEventType, type Meta } from "@/lib/analytics/client";

const TYPES = new Set<ClientEventType>([
  "wa_click",
  "share",
  "bio_click",
  "banner_click",
  "follow_click",
]);

/** Memetakan atribut `data-track-*` sebuah elemen menjadi meta event. `data-track-link-id` menjadi `link_id`. */
function metaOf(el: HTMLElement): Meta {
  const meta: Meta = {};
  for (const [k, v] of Object.entries(el.dataset)) {
    if (!k.startsWith("track") || k === "track" || v === undefined) continue;
    const key = k
      .slice(5)
      .replace(/^[A-Z]/, (c) => c.toLowerCase())
      .replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
    meta[key] = v.slice(0, 40);
  }
  return meta;
}

/**
 * Mencatat `page_view` pada setiap perpindahan halaman dan klik yang ditandai `data-track="<jenis>"`.
 * Tautan wa.me tanpa tanda dicatat sebagai `wa_click` dengan `kind: other`.
 * Dimuat setelah browser idle (lihat DeferredTelemetry), jadi tidak menambah JS awal.
 */
export function Tracker() {
  const pathname = usePathname();
  useEffect(() => track("page_view"), [pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      const el = target?.closest<HTMLElement>("[data-track], a[href*='wa.me']");
      if (!el) return;
      const declared = el.dataset.track as ClientEventType | undefined;
      const type = declared ?? "wa_click";
      if (!TYPES.has(type)) return;
      const meta = metaOf(el);
      if (type === "wa_click" && !meta.kind) meta.kind = "other";
      track(type, meta, el.dataset.trackProduct);
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);
  return null;
}
