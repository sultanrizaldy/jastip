"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { whenIdle } from "@/lib/idle";
import { IconMenu } from "@/components/ui/icons";
import { useUi } from "@/stores/ui";

// Radix Dialog dan isi menu baru diunduh saat menu pertama dibuka (anggaran JS awal, CLAUDE.md).
const MobileMenuSheet = dynamic(
  () => import("./mobile-menu-sheet").then((m) => m.MobileMenuSheet),
  {
    ssr: false,
  },
);

export function MobileMenu() {
  const open = useUi((s) => s.menuOpen);
  const setOpen = useUi((s) => s.setMenuOpen);
  const [wanted, setWanted] = useState(false);
  useEffect(() => whenIdle(() => void import("./mobile-menu-sheet")), []);
  if (open && !wanted) setWanted(true);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Buka menu"
        className="border-line-strong inline-grid size-11 place-items-center rounded-full border md:hidden"
      >
        <IconMenu size={20} />
      </button>
      {wanted ? <MobileMenuSheet /> : null}
    </>
  );
}
