import { IconSearch } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

/** Pencarian pil. Untuk F1 berupa form GET ke /katalog; overlay pencarian menunggu desain disetujui. */
export function SearchPill({ className }: { className?: string }) {
  return (
    <form action="/katalog" role="search" className={cn("relative", className)}>
      <label htmlFor="site-search" className="sr-only">
        Cari barang
      </label>
      <IconSearch
        size={18}
        className="text-muted pointer-events-none absolute top-1/2 left-4 -translate-y-1/2"
      />
      <input
        id="site-search"
        name="q"
        type="search"
        placeholder="Search Samba, Campus, Crocs"
        maxLength={80}
        className="rounded-pill border-line-strong placeholder:text-subtle focus-visible:border-ink h-11 w-full border bg-white pr-4 pl-11 text-[14px]"
      />
    </form>
  );
}
