"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useUi } from "@/stores/ui";

// Drawer (Radix Dialog + harga server) baru diunduh saat Titipan pertama dibuka.
const TitipanDrawer = dynamic(() => import("./titipan-drawer").then((m) => m.TitipanDrawer), {
  ssr: false,
});

export function TitipanDrawerLazy({ waNumber }: { waNumber: string }) {
  const open = useUi((s) => s.titipanOpen);
  const [wanted, setWanted] = useState(false);
  if (open && !wanted) setWanted(true);
  return wanted ? <TitipanDrawer waNumber={waNumber} /> : null;
}
