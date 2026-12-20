"use client";

import Link from "next/link";
import { Sheet } from "@/components/ui/sheet";
import { cn } from "@/lib/cn";
import { HELP_ITEMS, NAV_ITEMS } from "@/lib/site-nav";
import { useUi } from "@/stores/ui";
import { SearchPill } from "./search-pill";

export function MobileMenuSheet() {
  const open = useUi((s) => s.menuOpen);
  const setOpen = useUi((s) => s.setMenuOpen);
  return (
    <Sheet open={open} onOpenChange={setOpen} title="Menu" side="right">
      <div className="space-y-6 px-5 py-5 md:px-7">
        <SearchPill />
        <nav aria-label="Menu utama">
          <ul>
            {NAV_ITEMS.map((item) => (
              <li key={item.label} className="border-line border-b">
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "font-display flex min-h-14 items-center text-[30px] font-semibold",
                    item.accent && "text-rasp",
                  )}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <ul className="text-muted flex flex-wrap gap-x-5 gap-y-1 text-[14px]">
          {HELP_ITEMS.map((item) => (
            <li key={item.label}>
              <Link
                href={item.href}
                onClick={() => setOpen(false)}
                className="inline-flex min-h-11 items-center"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </Sheet>
  );
}
