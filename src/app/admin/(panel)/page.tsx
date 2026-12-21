import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/admin/page-head";
import { ButtonLink } from "@/components/ui/button";
import { getCatalogHealth } from "@/lib/admin/products";
import { getDashboardStats } from "@/lib/admin/dashboard";
import { labelOf } from "@/lib/admin/stats";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

export default async function DashboardPage() {
  const [h, d] = await Promise.all([getCatalogHealth(), getDashboardStats()]);
  const rate = d.summary.waRate30 === null ? "–" : `${(d.summary.waRate30 * 100).toFixed(1)}%`;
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
      <section aria-label="Klik WhatsApp" className="mt-10">
        <h2 className="font-display text-[28px] font-semibold">
          Klik <i className="text-rasp">WhatsApp</i>
        </h2>
        {!d.hasData ? (
          <p className="text-muted mt-2 max-w-prose text-[14px]">
            Belum ada data. Bagikan link bio atau link kampanye untuk mulai.
          </p>
        ) : null}
        <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {[
            { label: "7 hari", value: d.summary.wa7 },
            { label: "30 hari", value: d.summary.wa30 },
            { label: "Sesi 30 hari", value: d.summary.sessions30 },
            { label: "Tingkat klik WA", value: rate },
          ].map((c) => (
            <li key={c.label} className="border-line rounded-lg border p-5">
              <p className="text-muted text-[12px] font-bold tracking-[0.1em] uppercase">
                {c.label}
              </p>
              <p className="font-display mt-2 text-[36px] leading-none font-semibold tabular-nums">
                {c.value}
              </p>
            </li>
          ))}
        </ul>
        <p className="text-muted mt-2 text-[12px]">
          Sesi dihitung per hari, jadi orang yang sama di hari berbeda terhitung dua kali.
        </p>
      </section>

      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <section aria-label="Per kanal">
          <h2 className="font-display text-[24px] font-semibold">Per kanal</h2>
          {d.summary.channels.length === 0 ? (
            <p className="text-muted mt-2 text-[14px]">Belum ada klik WhatsApp.</p>
          ) : (
            <table className="mt-3 w-full text-left text-[14px]">
              <thead className="text-muted text-[12px] uppercase">
                <tr>
                  <th className="py-2 font-bold">Kanal</th>
                  <th className="py-2 text-right font-bold">7 hari</th>
                  <th className="py-2 text-right font-bold">30 hari</th>
                </tr>
              </thead>
              <tbody className="divide-line divide-y">
                {d.summary.channels.map((c) => (
                  <tr key={`${c.source}|${c.medium}`}>
                    <td className="py-2">
                      {labelOf(c.source, "langsung")}
                      {c.medium ? ` · ${c.medium}` : ""}
                    </td>
                    <td className="py-2 text-right tabular-nums">{c.wa7}</td>
                    <td className="py-2 text-right tabular-nums">{c.wa30}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section aria-label="Produk paling diminati">
          <h2 className="font-display text-[24px] font-semibold">Paling diminati</h2>
          {d.popular7.length === 0 && d.popular30.length === 0 ? (
            <p className="text-muted mt-2 text-[14px]">
              Belum ada data. Skor = dilihat + 5 × klik WhatsApp.
            </p>
          ) : (
            <table className="mt-3 w-full text-left text-[14px]">
              <caption className="text-muted pb-2 text-left text-[12px]">
                30 hari. Skor = dilihat + 5 × klik WhatsApp.
              </caption>
              <tbody className="divide-line divide-y">
                {d.popular30.map((p) => (
                  <tr key={p.productId}>
                    <td className="py-2">{p.name}</td>
                    <td className="py-2 text-right tabular-nums">
                      {p.views} dilihat · {p.wa} WA
                    </td>
                    <td className="py-2 text-right font-semibold tabular-nums">{p.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section aria-label="Kampanye">
          <h2 className="font-display text-[24px] font-semibold">Kampanye</h2>
          {d.summary.campaigns.length === 0 ? (
            <p className="text-muted mt-2 text-[14px]">
              Belum ada kampanye terukur.{" "}
              <Link href="/admin/link" className="underline underline-offset-4">
                Buat link kampanye
              </Link>
              .
            </p>
          ) : (
            <table className="mt-3 w-full text-left text-[14px]">
              <thead className="text-muted text-[12px] uppercase">
                <tr>
                  <th className="py-2 font-bold">Campaign</th>
                  <th className="py-2 text-right font-bold">Kunjungan</th>
                  <th className="py-2 text-right font-bold">Klik WA</th>
                </tr>
              </thead>
              <tbody className="divide-line divide-y">
                {d.summary.campaigns.map((c) => (
                  <tr key={c.campaign}>
                    <td className="py-2">{c.campaign}</td>
                    <td className="py-2 text-right tabular-nums">{c.views}</td>
                    <td className="py-2 text-right tabular-nums">{c.waClicks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section aria-label="Modul marketing">
          <h2 className="font-display text-[24px] font-semibold">Modul marketing</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {d.campaignModules.map((m) => (
              <li key={m.kind}>
                <Link
                  href={`/admin/marketing/${m.kind}`}
                  className="rounded-pill border-line-strong hover:bg-bone inline-flex min-h-11 items-center border px-4 text-[13px] font-semibold"
                >
                  {m.label}: {m.live} tayang{m.scheduled ? `, ${m.scheduled} terjadwal` : ""}
                </Link>
              </li>
            ))}
          </ul>
          {d.modules.length === 0 ? (
            <p className="text-muted mt-3 text-[14px]">Belum ada klik pada modul.</p>
          ) : (
            <table className="mt-3 w-full text-left text-[14px]">
              <caption className="text-muted pb-2 text-left text-[12px]">Klik 30 hari.</caption>
              <tbody className="divide-line divide-y">
                {d.modules.map((m) => (
                  <tr key={`${m.module}:${m.id}`}>
                    <td className="py-2">{m.label}</td>
                    <td className="text-muted py-2">{m.module}</td>
                    <td className="py-2 text-right font-semibold tabular-nums">{m.clicks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </>
  );
}
