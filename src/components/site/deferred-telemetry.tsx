"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

// Telemetri performa tidak dibutuhkan untuk interaksi pertama, jadi diunduh setelah browser idle.
// Ini menjaga JS awal di bawah anggaran 150 KB gz (CLAUDE.md aturan keras 4). Web Vitals tetap
// terbaca karena pengamat performa membaca entri yang sudah tercatat.
const Analytics = dynamic(() => import("@vercel/analytics/next").then((m) => m.Analytics), {
  ssr: false,
});
const SpeedInsights = dynamic(
  () => import("@vercel/speed-insights/next").then((m) => m.SpeedInsights),
  { ssr: false },
);

export function DeferredTelemetry() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // Safari lama belum punya requestIdleCallback; tipe DOM menganggapnya selalu ada.
    const idle = (window as Partial<Window>).requestIdleCallback;
    if (typeof idle === "function") {
      const id = idle.call(window, () => setReady(true), { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(() => setReady(true), 2000);
    return () => clearTimeout(id);
  }, []);
  return ready ? (
    <>
      <Analytics />
      <SpeedInsights />
    </>
  ) : null;
}
