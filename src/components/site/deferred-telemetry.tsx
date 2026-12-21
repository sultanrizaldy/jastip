"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { whenIdle } from "@/lib/idle";

// Telemetri performa tidak dibutuhkan untuk interaksi pertama, jadi diunduh setelah browser idle.
// Ini menjauhkan telemetri dari jalur kritis (penghematan JS awal kecil, sekitar 1 KB gz). Web Vitals tetap
// terbaca karena pengamat performa membaca entri yang sudah tercatat.
const Analytics = dynamic(() => import("@vercel/analytics/next").then((m) => m.Analytics), {
  ssr: false,
});
const Tracker = dynamic(() => import("@/components/analytics/tracker").then((m) => m.Tracker), {
  ssr: false,
});
const SpeedInsights = dynamic(
  () => import("@vercel/speed-insights/next").then((m) => m.SpeedInsights),
  { ssr: false },
);

export function DeferredTelemetry() {
  const [ready, setReady] = useState(false);
  useEffect(() => whenIdle(() => setReady(true), 4000), []);
  return ready ? (
    <>
      <Analytics />
      <SpeedInsights />
      <Tracker />
    </>
  ) : null;
}
