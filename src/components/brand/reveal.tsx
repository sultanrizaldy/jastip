"use client";

import { useEffect, useRef, type ElementType, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Menambah kelas `.in` sekali saat elemen terlihat (scroll reveal, ring, garis pena, catatan tangan).
 * Tanpa JS atau dengan reduced motion, kontennya tetap tampil lewat CSS.
 */
export function Reveal({
  as: Tag = "div",
  index = 0,
  className,
  children,
  threshold = 0.2,
}: {
  as?: ElementType;
  /** Urutan untuk stagger 60 ms. */
  index?: number;
  className?: string;
  children: ReactNode;
  threshold?: number;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      el.classList.add("in");
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.classList.add("in");
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return (
    <Tag
      ref={ref}
      className={cn("reveal", className)}
      style={{ "--i": index } as React.CSSProperties}
    >
      {children}
    </Tag>
  );
}
