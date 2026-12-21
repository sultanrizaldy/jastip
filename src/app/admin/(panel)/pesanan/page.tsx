import type { Metadata } from "next";
import Link from "next/link";
import { OrderStatusChip, PaymentStateChip } from "@/components/admin/order-chips";
import { PageHead } from "@/components/admin/page-head";
import { EmptyState } from "@/components/states/empty-state";
import { requireAdmin } from "@/lib/admin/session";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import { countByTab, isOrderTab, matchesQuery, ORDER_TABS, tabOf } from "@/lib/orders/inbox";
import { formatWhen } from "@/lib/orders/format-date";
import { listAdminOrders } from "@/lib/queries/admin-orders";

export const metadata: Metadata = { title: "Pesanan", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; q?: string }>;
}) {
  await requireAdmin(["owner", "editor", "cashier"]);
  const sp = await searchParams;
  const tab = isOrderTab(sp.tab) ? sp.tab : "baru";
  const q = (sp.q ?? "").slice(0, 80);
  const all = await listAdminOrders();
  const counts = countByTab(all);
  // A search looks across every tab so a buyer can be found whatever state the order is in.
  const rows = q ? all.filter((o) => matchesQuery(o, q)) : all.filter((o) => tabOf(o) === tab);

  return (
    <>
      <PageHead eyebrow="Pesanan" title="Inbox pesanan" italic="pesanan" />

      <form action="/admin/pesanan" role="search" className="mb-5 flex gap-3">
        <input type="hidden" name="tab" value={tab} />
        <label className="sr-only" htmlFor="order-q">
          Cari nomor, nama, atau WhatsApp
        </label>
        <input
          id="order-q"
          name="q"
          defaultValue={q}
          placeholder="Cari nomor, nama, atau WhatsApp"
          className="border-line-strong focus-visible:border-ink h-11 w-full max-w-md rounded-sm border bg-white px-4 text-[15px]"
        />
        <button className="bg-ink hover:bg-ink-soft rounded-pill h-11 px-6 text-[11px] font-bold tracking-[0.14em] text-white uppercase">
          Cari
        </button>
      </form>

      <nav aria-label="Tab pesanan" className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {ORDER_TABS.map((t) => {
          const active = !q && t.key === tab;
          return (
            <Link
              key={t.key}
              href={`/admin/pesanan?tab=${t.key}`}
              aria-current={active ? "page" : undefined}
              className={cn(
                "rounded-pill inline-flex min-h-11 shrink-0 items-center gap-2 border px-4 text-[12px] font-bold tracking-[0.08em] uppercase",
                active
                  ? "border-ink bg-ink text-white"
                  : "border-line-strong hover:bg-bone bg-white",
              )}
            >
              {t.label}
              <span className={cn("tabular-nums", active ? "text-white/70" : "text-muted")}>
                {counts[t.key]}
              </span>
            </Link>
          );
        })}
      </nav>

      {q ? (
        <p className="text-muted mb-4 text-[13px]">
          {rows.length} hasil untuk &ldquo;{q}&rdquo; di semua tab.{" "}
          <Link href={`/admin/pesanan?tab=${tab}`} className="text-rasp underline">
            Hapus pencarian
          </Link>
        </p>
      ) : null}

      {rows.length === 0 ? (
        <EmptyState title={q ? "Tidak ada yang" : "Belum ada"} accent={q ? "cocok" : "pesanan"}>
          {q
            ? "Coba nomor order, nama, atau empat angka terakhir WhatsApp."
            : "Pesanan baru muncul di sini begitu pembeli mengirim Titipan."}
        </EmptyState>
      ) : (
        <ul className="grid gap-3">
          {rows.map((o) => (
            <li key={o.id}>
              <Link
                href={`/admin/pesanan/${o.id}`}
                className="border-line hover:border-ink grid gap-3 rounded-lg border bg-white p-4 transition-colors md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] md:items-center md:gap-6 md:p-5"
              >
                <div className="min-w-0">
                  <p className="font-display text-[22px] leading-none font-semibold tabular-nums">
                    {o.number}
                  </p>
                  <p className="mt-1 truncate text-[14px]">
                    {o.customer.name}
                    <span className="text-muted">
                      {" "}
                      · {o.items.reduce((s, i) => s + i.qty, 0)} barang
                      {o.batchName ? ` · ${o.batchName}` : ""}
                    </span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <OrderStatusChip status={o.status} />
                  <PaymentStateChip state={o.paymentState} />
                  {o.payments.some((p) => p.state === "submitted") ? (
                    <span className="text-rasp text-[12px] font-bold">Bukti menunggu dicek</span>
                  ) : null}
                </div>
                <div className="md:text-right">
                  <p className="text-[16px] font-semibold tabular-nums">{formatRupiah(o.due)}</p>
                  <p className="text-muted text-[12px]">{formatWhen(o.submittedAt)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
