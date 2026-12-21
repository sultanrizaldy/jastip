"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { IconSearch } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { whenIdle } from "@/lib/idle";
import { useUi } from "@/stores/ui";

// Overlay (Radix Dialog + isi) baru diunduh saat pertama dibuka atau saat browser idle (anggaran JS awal).
const SearchOverlay = dynamic(() => import("./search-overlay").then((m) => m.SearchOverlay), {
  ssr: false,
});

/** Dipasang sekali di header. Overlay dan pintasan `/` serta Ctrl/⌘ K dimuat saat browser idle atau saat pertama dibuka. */
export function SearchHost() {
  const open = useUi((s) => s.searchOpen);
  const [wanted, setWanted] = useState(false);
  useEffect(
    () =>
      whenIdle(() => {
        void import("./search-overlay").then((m) => m.installSearchShortcuts());
      }),
    [],
  );
  if (open && !wanted) setWanted(true);
  return wanted ? <SearchOverlay /> : null;
}

function useOpenSearch() {
  const setOpen = useUi((s) => s.setSearchOpen);
  const setMenu = useUi((s) => s.setMenuOpen);
  return (e: React.MouseEvent) => {
    e.preventDefault();
    setMenu(false);
    setOpen(true);
  };
}

/**
 * Pil pencarian. Membuka overlay; tanpa JavaScript tetap berupa tautan ke katalog.
 */
export function SearchPill({ className }: { className?: string }) {
  const openSearch = useOpenSearch();
  return (
    <Link
      href="/katalog"
      onClick={openSearch}
      aria-label="Cari barang. Search Samba, Campus, Crocs"
      className={cn(
        "rounded-pill border-line-strong text-muted hover:bg-bone flex h-11 w-full items-center gap-3 border bg-white px-5 text-left text-[14px]",
        className,
      )}
    >
      <IconSearch size={18} className="shrink-0" />
      <span className="truncate">Search Samba, Campus, Crocs</span>
    </Link>
  );
}

/** Tombol ikon cari untuk layar sempit. */
export function SearchIconButton({ className }: { className?: string }) {
  const openSearch = useOpenSearch();
  return (
    <Link
      href="/katalog"
      onClick={openSearch}
      aria-label="Cari barang"
      className={cn(
        "border-line-strong hover:bg-bone inline-grid size-11 place-items-center rounded-full border",
        className,
      )}
    >
      <IconSearch size={20} />
    </Link>
  );
}
