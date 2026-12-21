import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPrintButton } from "@/components/admin/print-button";
import { PageHead } from "@/components/admin/page-head";
import { EmptyState } from "@/components/states/empty-state";
import { requireAdmin } from "@/lib/admin/session";
import { formatRupiah } from "@/lib/format";
import { buildShoppingList } from "@/lib/orders/shopping-list";
import { getAdminBatch } from "@/lib/queries/admin-f3";

export const metadata: Metadata = { title: "Daftar belanja", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminShoppingListPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin(["owner", "editor", "cashier"]);
  const { id } = await params;
  const data = await getAdminBatch(id);
  if (!data) notFound();
  const { batch, counts, lines } = data;
  const groups = buildShoppingList(lines);
  const total = groups.reduce((s, g) => s + g.qty, 0);

  return (
    <>
      <Link
        href="/admin/pesanan/batch"
        className="text-muted hover:text-ink mb-4 inline-flex min-h-11 items-center text-[13px] font-bold tracking-[0.1em] uppercase print:hidden"
      >
        ← Semua batch
      </Link>
      <PageHead
        eyebrow={batch.name}
        title="Daftar belanja"
        italic="belanja"
        actions={<AdminPrintButton label="Cetak daftar" />}
      />

      <dl className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["Pesanan di batch ini", String(counts.total)],
          ["Belum dicek stok", String(counts.unchecked)],
          ["Menunggu bayar", String(counts.awaitingPayment)],
          ["Estimasi total", formatRupiah(counts.estimate)],
        ].map(([k, v]) => (
          <div key={k} className="border-line rounded-lg border bg-white p-4">
            <dt className="text-muted text-[11px] font-bold tracking-[0.14em] uppercase">{k}</dt>
            <dd className="font-display mt-1 text-[28px] leading-none font-semibold tabular-nums">
              {v}
            </dd>
          </div>
        ))}
      </dl>

      {groups.length === 0 ? (
        <EmptyState title="Belum ada" accent="barang">
          Daftar belanja terisi dari pesanan di batch ini yang belum dibatalkan. Barang yang
          ditandai tidak ada tidak ikut dihitung.
        </EmptyState>
      ) : (
        <section aria-label="Daftar belanja per brand" className="grid gap-4">
          {groups.map((g) => (
            <div
              key={g.brand}
              className="border-line break-inside-avoid rounded-lg border bg-white p-5"
            >
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-[13px] font-bold tracking-[0.14em] uppercase">{g.brand}</h2>
                <span className="text-muted text-[13px]">
                  {g.models.length} model · {g.qty}×
                </span>
              </div>
              <ul className="divide-line mt-3 divide-y">
                {g.models.map((m) => (
                  <li
                    key={m.label}
                    className="flex flex-wrap items-baseline justify-between gap-3 py-2.5"
                  >
                    <span className="min-w-0">{m.label}</span>
                    <span className="text-[14px] tabular-nums">
                      {m.sizes.length > 0 ? (
                        <span className="text-muted mr-4">{m.sizes.join(" · ")}</span>
                      ) : null}
                      <b>{m.qty}×</b>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="text-muted text-[13px]">Total {total} pasang/barang untuk dibeli di JPO.</p>
        </section>
      )}
    </>
  );
}
