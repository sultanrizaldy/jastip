"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wordmark } from "@/components/brand/wordmark";
import { IconPlus } from "@/components/ui/icons";
import { signOut } from "@/lib/actions/auth";
import { cn } from "@/lib/cn";
import { ADMIN_NAV, ADMIN_TABS } from "@/lib/admin/nav";

const isActive = (pathname: string, href: string) =>
  href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);

/** Kerangka admin: sidebar pil di desktop, bar atas dan tab bawah di mobile (ADMIN 18.2). */
export function AdminShell({
  user,
  children,
}: {
  user: { displayName: string; role: string };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  return (
    <div className="bg-bone min-h-dvh md:grid md:grid-cols-[248px_1fr] md:gap-6 md:p-6">
      <aside className="hidden md:flex md:flex-col" aria-label="Navigasi admin">
        <Link href="/admin" className="px-3 py-2">
          <Wordmark size="sm" />
        </Link>
        <nav className="mt-6 flex-1">
          <ul className="space-y-1">
            {ADMIN_NAV.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active && !item.children ? "page" : undefined}
                    className={cn(
                      "rounded-pill flex h-11 items-center px-4 text-[14px] font-semibold",
                      active ? "bg-ink text-white" : "hover:bg-white",
                    )}
                  >
                    {item.label}
                  </Link>
                  {item.children && active ? (
                    <ul className="mt-1 mb-2 ml-3 space-y-1">
                      {item.children.map((c) => (
                        <li key={c.href}>
                          <Link
                            href={c.href}
                            aria-current={pathname === c.href ? "page" : undefined}
                            className={cn(
                              "rounded-pill flex h-9 items-center px-4 text-[13px]",
                              pathname === c.href ? "bg-blush font-semibold" : "hover:bg-white",
                            )}
                          >
                            {c.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="rounded-lg bg-white p-4">
          <p className="text-[14px] font-semibold">{user.displayName}</p>
          <p className="text-muted text-[12px] capitalize">{user.role}</p>
          <form action={signOut} className="mt-2">
            <button
              type="submit"
              className="text-muted inline-flex min-h-11 items-center text-[13px] underline underline-offset-4"
            >
              Keluar
            </button>
          </form>
        </div>
      </aside>

      <div className="min-w-0 md:rounded-xl md:bg-white">
        <header className="border-line flex h-[60px] items-center justify-between border-b bg-white px-4 md:h-[72px] md:border-0 md:bg-transparent md:px-9">
          <Link href="/admin" className="md:hidden">
            <Wordmark size="sm" />
          </Link>
          <p className="text-muted hidden text-[13px] md:block">Meja admin</p>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              target="_blank"
              className="rounded-pill border-line-strong hover:bg-bone inline-flex min-h-11 items-center border px-4 text-[13px] font-semibold"
            >
              Lihat situs
            </Link>
          </div>
        </header>
        <main id="admin-main" className="px-4 pt-6 pb-28 md:px-9 md:pb-12">
          {children}
        </main>
      </div>

      <nav
        aria-label="Navigasi bawah"
        className="border-line fixed inset-x-0 bottom-0 z-30 grid h-[72px] grid-cols-2 border-t bg-white md:hidden"
      >
        {ADMIN_TABS.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            aria-current={isActive(pathname, t.href) ? "page" : undefined}
            className={cn(
              "flex items-center justify-center text-[13px] font-semibold",
              isActive(pathname, t.href) ? "text-ink border-ink border-t-2" : "text-muted",
            )}
          >
            {t.label}
          </Link>
        ))}
        <Link
          href="/admin/produk/baru"
          aria-label="Tambah cepat"
          className="bg-rasp fixed right-4 bottom-[88px] z-40 grid size-[60px] place-items-center rounded-full text-white shadow-[0_8px_24px_rgba(21,16,19,.25)] md:hidden"
        >
          <IconPlus size={26} />
        </Link>
      </nav>
    </div>
  );
}
