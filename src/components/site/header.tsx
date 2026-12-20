import Link from "next/link";
import { Wordmark } from "@/components/brand/wordmark";
import { IconHeart } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { NAV_ITEMS } from "@/lib/site-nav";
import { MobileMenu } from "./mobile-menu";
import { SearchPill } from "./search-pill";
import { TitipanButton } from "./titipan-button";

/** Header: desktop tiga kolom (menu / wordmark / aksi), mobile menu / wordmark / Titipan (DESIGN 4.6). */
export function Header() {
  return (
    <header className="border-line sticky top-0 z-40 border-b bg-white/95 backdrop-blur">
      <div className="mx-auto grid h-[60px] max-w-[1440px] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4 px-[var(--gutter)] md:h-[84px]">
        <div className="flex items-center">
          <MobileMenu />
          <nav aria-label="Menu utama" className="hidden md:block">
            <ul className="flex items-center gap-6">
              {NAV_ITEMS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className={cn(
                      "inline-flex min-h-11 items-center text-[14px] font-semibold hover:underline hover:underline-offset-4",
                      item.accent && "text-rasp",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <Link href="/" aria-label="Jastip Premium, ke beranda" className="justify-self-center">
          <Wordmark />
        </Link>
        <div className="flex items-center justify-end gap-3">
          <SearchPill className="hidden w-[240px] lg:block" />
          <Link
            href="/favorit"
            aria-label="Favorit"
            className="border-line-strong hover:bg-bone hidden size-11 place-items-center rounded-full border md:inline-grid"
          >
            <IconHeart size={18} />
          </Link>
          <TitipanButton />
        </div>
      </div>
    </header>
  );
}
