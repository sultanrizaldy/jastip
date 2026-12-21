import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/admin/page-head";
import { EmptyState } from "@/components/states/empty-state";
import { requireAdmin } from "@/lib/admin/session";
import { formatRupiah } from "@/lib/format";
import { formatWhen } from "@/lib/orders/format-date";
import { maskWhatsapp } from "@/lib/orders/mask";
import { listAdminCustomers } from "@/lib/queries/admin-f3";

export const metadata: Metadata = { title: "Pelanggan", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireAdmin(["owner", "editor", "cashier"]);
  const q = ((await searchParams).q ?? "").slice(0, 80);
  const rows = await listAdminCustomers(q);
  return (
    <>
      <PageHead eyebrow="Pesanan" title="Pelanggan" italic="Pelanggan" />
      <p className="text-muted -mt-3 mb-5 text-[13px]">
        Catatan dari pesanan, bukan akun. Nomor disamarkan di daftar. Data pribadi tidak masuk log
        atau analitik.
      </p>
      <form action="/admin/pelanggan" role="search" className="mb-5 flex gap-3">
        <label className="sr-only" htmlFor="cust-q">
          Cari nama atau nomor
        </label>
        <input
          id="cust-q"
          name="q"
          defaultValue={q}
          placeholder="Cari nama atau nomor"
          className="border-line-strong focus-visible:border-ink h-11 w-full max-w-md rounded-sm border bg-white px-4 text-[15px]"
        />
        <button className="bg-ink hover:bg-ink-soft rounded-pill h-11 px-6 text-[11px] font-bold tracking-[0.14em] text-white uppercase">
          Cari
        </button>
      </form>
      {rows.length === 0 ? (
        <EmptyState title={q ? "Tidak ada yang" : "Belum ada"} accent={q ? "cocok" : "pelanggan"}>
          {q
            ? "Coba nama atau empat angka terakhir nomor WhatsApp."
            : "Pelanggan tercatat otomatis saat pembeli mengirim Titipan pertamanya."}
        </EmptyState>
      ) : (
        <ul className="grid gap-3">
          {rows.map((c) => (
            <li key={c.id}>
              <Link
                href={`/admin/pelanggan/${c.id}`}
                className="border-line hover:border-ink grid gap-2 rounded-lg border bg-white p-4 transition-colors md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] md:items-center md:gap-6 md:p-5"
              >
                <div className="min-w-0">
                  <p className="truncate text-[16px] font-semibold">{c.name}</p>
                  <p className="text-muted text-[13px]">
                    Marketing: {c.marketingOptIn ? "ya" : "tidak"}
                  </p>
                </div>
                <p className="text-[14px] tabular-nums">{maskWhatsapp(c.whatsapp)}</p>
                <div className="md:text-right">
                  <p className="text-[14px] tabular-nums">
                    {c.ordersCount} pesanan · {formatRupiah(c.totalConfirmed)}
                  </p>
                  <p className="text-muted text-[12px]">{formatWhen(c.lastOrderAt)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
