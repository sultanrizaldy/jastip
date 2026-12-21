"use client";

import { useEffect, useState, type ComponentType } from "react";
import { whenIdle } from "@/lib/idle";

type Rail = ComponentType<{ excludeId?: string }>;

/** Rak dimuat saat browser idle (bukan di JS awal): modulnya diunduh lewat import dinamis setelah halaman interaktif. */
export function RecentlyViewedLazy({ excludeId }: { excludeId?: string }) {
  const [Rail, setRail] = useState<Rail | null>(null);
  useEffect(
    () =>
      whenIdle(() => {
        void import("./recently-viewed").then((m) => setRail(() => m.default));
      }),
    [],
  );
  return Rail ? <Rail excludeId={excludeId} /> : null;
}
