"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { whenIdle } from "@/lib/idle";
import type { OpenBatch } from "@/lib/queries/batches";
import { useUi } from "@/stores/ui";

// Drawer (Radix Dialog + harga server) baru diunduh saat Titipan pertama dibuka.
const TitipanDrawer = dynamic(() => import("./titipan-drawer").then((m) => m.TitipanDrawer), {
  ssr: false,
});

export function TitipanDrawerLazy({
  waNumber,
  batch,
}: {
  waNumber: string;
  batch: OpenBatch | null;
}) {
  const open = useUi((s) => s.titipanOpen);
  const [wanted, setWanted] = useState(false);
  // Unduh chunk saat idle supaya buka pertama tidak menunggu jaringan. Memasang drawer tertutup lebih awal
  // terukur lebih buruk (frame 67-117 ms saat dibuka), jadi hanya chunk-nya yang dipanaskan.
  useEffect(() => whenIdle(() => void import("./titipan-drawer")), []);
  if (open && !wanted) setWanted(true);
  return wanted ? <TitipanDrawer waNumber={waNumber} batch={batch} /> : null;
}
