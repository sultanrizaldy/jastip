import Link from "next/link";
import { Wordmark } from "@/components/brand/wordmark";
import type { PublicSettings } from "@/lib/queries/settings";
import type { Brand } from "@/lib/queries/taxonomy";
import { HELP_ITEMS, NAV_ITEMS } from "@/lib/site-nav";
import { SocialButtons } from "./socials";

export function Footer({ settings, brands }: { settings: PublicSettings; brands: Brand[] }) {
  const col = "text-[14px] leading-8";
  const head = "text-subtle mb-3 text-[11px] font-bold tracking-[0.14em] uppercase";
  return (
    <footer className="border-line mt-24 border-t bg-white">
      <div className="mx-auto max-w-[1440px] px-[var(--gutter)] py-14">
        <div className="grid gap-10 text-center md:grid-cols-[1.4fr_3fr] md:text-left">
          <div>
            <Wordmark />
            <p className="text-muted mx-auto mt-4 max-w-xs text-[14px] md:mx-0">
              Jasa titip Jakarta Premium Outlet. Pilih barangnya, kirim Titipan, kami cek stok di
              toko.
            </p>
            {settings.store.address ? (
              <p className="text-subtle mt-3 text-[13px]">{settings.store.address}</p>
            ) : null}
          </div>
          <div className="col-span-1 grid grid-cols-2 gap-8 md:col-span-3 md:grid-cols-3">
            <nav aria-label="Shop">
              <p className={head}>Shop</p>
              <ul className={col}>
                {NAV_ITEMS.map((i) => (
                  <li key={i.label}>
                    <Link href={i.href} className="hover:underline">
                      {i.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <nav aria-label="Help">
              <p className={head}>Help</p>
              <ul className={col}>
                {HELP_ITEMS.map((i) => (
                  <li key={i.label}>
                    <Link href={i.href} className="hover:underline">
                      {i.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <nav aria-label="Brands" className="max-md:col-span-2">
              <p className={head}>Brands</p>
              <ul className={col}>
                {brands.slice(0, 6).map((b) => (
                  <li key={b.id}>
                    <Link href={`/katalog?brand=${b.slug}`} className="hover:underline">
                      {b.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
        <div className="border-line mt-10 flex flex-col items-center gap-4 border-t pt-8 md:flex-row md:justify-between">
          <div className="flex flex-col items-center gap-3 md:flex-row">
            <p className="text-[12px] font-bold tracking-[0.14em] uppercase">Follow along</p>
            <SocialButtons social={settings.social} />
          </div>
          <p className="text-subtle text-[12px]">© {new Date().getFullYear()} Jastip Premium</p>
        </div>
      </div>
    </footer>
  );
}
