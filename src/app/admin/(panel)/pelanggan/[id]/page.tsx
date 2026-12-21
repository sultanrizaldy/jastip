import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AnonymizeCustomer } from "@/components/admin/anonymize-customer";
import { OrderStatusChip } from "@/components/admin/order-chips";
import { requireAdmin } from "@/lib/admin/session";
import { formatRupiah } from "@/lib/format";
import { formatWhen } from "@/lib/orders/format-date";
import { getAdminCustomer } from "@/lib/queries/admin-f3";

export const metadata: Metadata = { title: "Detail pelanggan", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminCustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdmin(["owner", "editor", "cashier"]);
  const { id } = await params;
  const data = await getAdminCustomer(id);
  if (!data) notFound();
  const { customer: c, orders } = data;
  const anonymized = c.anonymizedAt !== null;
  const eyebrow = "text-[11px] font-bold tracking-[0.14em] uppercase";
  const card = "border-line rounded-lg border bg-white p-5";

  return (
    <>
      <Link
        href="/admin/pelanggan"
        className="text-muted hover:text-ink mb-4 inline-flex min-h-11 items-center text-[13px] font-bold tracking-[0.1em] uppercase"
      >
        ← Semua pelanggan
      </Link>
      <p className={`${eyebrow} text-rasp`}>Pelanggan</p>
      <h1 className="font-display mt-1 text-[40px] leading-none font-semibold md:text-[52px]">
        {c.name}
      </h1>
      <p className="text-muted mt-2 text-[14px] tabular-nums">
        {anonymized ? "Dianonimkan" : `+${c.whatsapp}`} · pelanggan sejak {formatWhen(c.createdAt)}
      </p>

      <dl className="my-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["Pesanan", String(c.ordersCount)],
          ["Total belanja", formatRupiah(c.totalConfirmed)],
          ["Kredit tercatat", formatRupiah(c.credit)],
          ["Terakhir", formatWhen(c.lastOrderAt)],
        ].map(([k, v]) => (
          <div key={k} className={card}>
            <dt className={`${eyebrow} text-muted`}>{k}</dt>
            <dd className="font-display mt-1 text-[26px] leading-none font-semibold tabular-nums">
              {v}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className={card} aria-labelledby="consent-h">
          <h2 id="consent-h" className={`${eyebrow} mb-3`}>
            Persetujuan
          </h2>
          <p className="text-[14px]">
            Kebijakan privasi {c.consentVersion} · {formatWhen(c.consentAt)}
          </p>
          <p className="mt-1 text-[14px]">
            Kabar restock dan promo: {c.marketingOptIn ? "ya" : "tidak"}
          </p>
        </section>

        <section className={card} aria-labelledby="orders-h">
          <h2 id="orders-h" className={`${eyebrow} mb-3`}>
            Riwayat pesanan
          </h2>
          {orders.length === 0 ? (
            <p className="text-muted text-[14px]">Belum ada pesanan.</p>
          ) : (
            <ul className="divide-line divide-y">
              {orders.map((o) => (
                <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                  <Link
                    href={`/admin/pesanan/${o.id}`}
                    className="font-semibold tabular-nums underline-offset-4 hover:underline"
                  >
                    {o.number}
                  </Link>
                  <span className="text-muted text-[13px]">{formatWhen(o.submittedAt)}</span>
                  <span className="text-[14px] tabular-nums">{formatRupiah(o.due)}</span>
                  <OrderStatusChip status={o.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className={`${card} mt-6`} aria-labelledby="anon-h">
        <h2 id="anon-h" className={`${eyebrow} mb-2`}>
          Anonimkan pelanggan
        </h2>
        <p className="text-ink-soft mb-4 text-[14px]">
          Nama, nomor, dan alamat diganti penanda. Pesanan dan angka tetap ada untuk pembukuan.
          Tidak bisa dibatalkan.
        </p>
        {anonymized ? (
          <p className="text-muted text-[14px]">
            Sudah dianonimkan pada {formatWhen(c.anonymizedAt)}.
          </p>
        ) : session.role === "owner" ? (
          <AnonymizeCustomer id={c.id} disabled={false} />
        ) : (
          <p className="text-muted text-[14px]">Hanya pemilik yang bisa menganonimkan.</p>
        )}
      </section>
    </>
  );
}
