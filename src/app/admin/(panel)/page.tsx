import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DashboardStats, DashboardStatsSkeleton } from "@/components/admin/dashboard-stats";
import { PageHead } from "@/components/admin/page-head";
import { ButtonLink } from "@/components/ui/button";
import { getCatalogHealth } from "@/lib/admin/products";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

export default async function DashboardPage() {
  const h = await getCatalogHealth();
  const cards = [
    { label: "Tayang", value: h.live, href: "/admin/produk?status=available" },
    { label: "Draft", value: h.draft, href: "/admin/produk?status=draft" },
    { label: "Habis", value: h.soldOut, href: "/admin/produk?status=sold_out" },
    { label: "Tanpa foto", value: h.noPhoto, href: "/admin/produk?issue=no_photo" },
  ];
  return (
    <>
      <PageHead
        eyebrow="Hari ini"
        title="Meja kerja"
        italic="kerja"
        actions={<ButtonLink href="/admin/produk/baru">Tambah cepat</ButtonLink>}
      />
      <section aria-label="Kesehatan katalog">
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {cards.map((c) => (
            <li key={c.label}>
              <Link
                href={c.href}
                className="border-line hover:border-ink block rounded-lg border p-5"
              >
                <p className="text-muted text-[12px] font-bold tracking-[0.1em] uppercase">
                  {c.label}
                </p>
                <p className="font-display mt-2 text-[44px] leading-none font-semibold tabular-nums">
                  {c.value}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <Suspense fallback={<DashboardStatsSkeleton />}>
        <DashboardStats />
      </Suspense>
    </>
  );
}
