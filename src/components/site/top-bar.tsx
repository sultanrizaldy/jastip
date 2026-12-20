import type { PublicSettings } from "@/lib/queries/settings";

/** Bar atas desktop (DESIGN 4.6). Jumlah item dari database, bukan hardcode. */
export function TopBar({ liveCount, settings }: { liveCount: number; settings: PublicSettings }) {
  return (
    <aside aria-label="Info toko" className="bg-ink hidden h-10 text-[12px] text-white md:block">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-[var(--gutter)]">
        <p className="font-semibold">
          <span className="text-blush">{liveCount} items live</span>
          <span className="mx-2 opacity-40">·</span>
          {settings.store.name === "Jastip Premium" ? "JPO Alam Sutera" : settings.store.name}
        </p>
        <p className="opacity-80">Bayar setelah stok dikonfirmasi admin</p>
        <p className="font-semibold tracking-[0.08em]">ID · IDR</p>
      </div>
    </aside>
  );
}
