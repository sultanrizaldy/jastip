import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/admin/page-head";
import { STATUS_LABELS, StatusBadge } from "@/components/admin/status-badge";
import { ProductImage } from "@/components/catalog/product-image";
import { EmptyState } from "@/components/states/empty-state";
import { ButtonLink } from "@/components/ui/button";
import { listAdminProducts } from "@/lib/admin/products";
import { formatRupiah } from "@/lib/format";
import {
  ADMIN_PAGE_SIZE,
  PRODUCT_STATUSES,
  parseAdminFilters,
  serializeAdminFilters,
  type AdminFilters,
} from "@/lib/schemas/admin-filters";

export const metadata: Metadata = { title: "Produk", robots: { index: false } };
export const dynamic = "force-dynamic";

const href = (f: Partial<AdminFilters>) => {
  const qs = serializeAdminFilters(f);
  return qs ? `/admin/produk?${qs}` : "/admin/produk";
};

const dateFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const f = parseAdminFilters(await searchParams);
  const { rows, total, pageCount } = await listAdminProducts(f);
  const tabs: { label: string; status?: AdminFilters["status"] }[] = [
    { label: "Semua" },
    ...PRODUCT_STATUSES.map((s) => ({ label: STATUS_LABELS[s], status: s })),
  ];

  return (
    <>
      <PageHead
        eyebrow="Katalog"
        title="Semua produk"
        italic="produk"
        actions={<ButtonLink href="/admin/produk/baru">Tambah cepat</ButtonLink>}
      />

      <nav
        aria-label="Status produk"
        className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0"
      >
        {tabs.map((t) => {
          const active = f.status === t.status;
          return (
            <Link
              key={t.label}
              href={href({ ...f, status: t.status, page: 1 })}
              aria-current={active ? "page" : undefined}
              className={`rounded-pill inline-flex h-11 shrink-0 items-center border px-4 text-[13px] font-semibold ${active ? "border-ink bg-ink text-white" : "border-line-strong hover:bg-bone"}`}
            >
              {t.label}
            </Link>
          );
        })}
      </nav>

      <form action="/admin/produk" role="search" className="mb-6 flex flex-wrap items-center gap-3">
        {f.status ? <input type="hidden" name="status" value={f.status} /> : null}
        <label htmlFor="admin-q" className="sr-only">
          Cari produk
        </label>
        <input
          id="admin-q"
          name="q"
          type="search"
          defaultValue={f.q ?? ""}
          placeholder="Cari nama atau merek"
          className="rounded-pill border-line-strong bg-bone focus-visible:border-ink h-11 w-full max-w-[420px] border px-5 text-[14px]"
        />
        <label htmlFor="admin-sort" className="sr-only">
          Urutkan
        </label>
        <select
          id="admin-sort"
          name="sort"
          defaultValue={f.sort}
          className="rounded-pill border-line-strong h-11 border bg-white px-4 text-[14px]"
        >
          <option value="updated">Diperbarui</option>
          <option value="name">Nama</option>
          <option value="price">Harga</option>
          <option value="save">Hemat</option>
          <option value="published">Tanggal terbit</option>
        </select>
        <button
          type="submit"
          className="rounded-pill border-ink inline-flex h-11 items-center border px-5 text-[13px] font-bold"
        >
          Terapkan
        </button>
        {f.issue ? (
          <Link
            href={href({ ...f, issue: undefined })}
            className="text-rasp text-[13px] font-semibold underline underline-offset-4"
          >
            Hapus filter “{f.issue === "no_photo" ? "tanpa foto" : "tanpa harga e-commerce"}”
          </Link>
        ) : null}
      </form>

      <p className="text-muted mb-3 text-[13px]" aria-live="polite">
        {total} produk{f.q ? ` untuk “${f.q}”` : ""}
      </p>

      {rows.length === 0 ? (
        <EmptyState
          title="Belum ada produk"
          accent="di sini"
          action={<ButtonLink href="/admin/produk/baru">Tambah yang pertama</ButtonLink>}
        >
          Coba ubah filter, atau tambah produk baru.
        </EmptyState>
      ) : (
        <>
          <table className="hidden w-full text-left text-[14px] md:table">
            <caption className="sr-only">Daftar produk</caption>
            <thead>
              <tr className="border-line text-muted border-b text-[12px] tracking-[0.08em] uppercase">
                <th className="py-3 pr-3 font-bold">Produk</th>
                <th className="py-3 pr-3 font-bold">Kategori</th>
                <th className="py-3 pr-3 text-right font-bold">Harga jual</th>
                <th className="py-3 pr-3 text-right font-bold">Hemat</th>
                <th className="py-3 pr-3 font-bold">Status</th>
                <th className="py-3 font-bold">Diperbarui</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-line hover:bg-bone/60 border-b">
                  <td className="py-3 pr-3">
                    <Link href={`/admin/produk/${r.id}`} className="flex items-center gap-3">
                      <span className="bg-bone relative block h-14 w-11 shrink-0 overflow-hidden rounded-sm">
                        {r.coverPath ? (
                          <ProductImage path={r.coverPath} alt="" sizes="44px" />
                        ) : null}
                      </span>
                      <span>
                        <span className="text-muted block text-[11px] font-bold tracking-[0.1em] uppercase">
                          {r.brand}
                        </span>
                        <span className="font-semibold">{r.name}</span>
                        {r.color ? <span className="text-muted"> · {r.color}</span> : null}
                        {r.imageCount === 0 ? (
                          <span className="text-rasp ml-2 text-[12px] font-semibold">
                            tanpa foto
                          </span>
                        ) : null}
                      </span>
                    </Link>
                  </td>
                  <td className="py-3 pr-3">{r.category}</td>
                  <td className="py-3 pr-3 text-right tabular-nums">
                    {formatRupiah(r.sellingPrice)}
                  </td>
                  <td className="py-3 pr-3 text-right tabular-nums">
                    {r.savePct ? `${r.savePct}%` : "-"}
                  </td>
                  <td className="py-3 pr-3">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="text-muted py-3">{dateFmt.format(new Date(r.updatedAt))}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="space-y-3 md:hidden">
            {rows.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/admin/produk/${r.id}`}
                  className="border-line flex gap-3 rounded-lg border p-3"
                >
                  <span className="bg-bone relative block h-[88px] w-[70px] shrink-0 overflow-hidden rounded-sm">
                    {r.coverPath ? <ProductImage path={r.coverPath} alt="" sizes="70px" /> : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="text-muted block text-[11px] font-bold tracking-[0.1em] uppercase">
                      {r.brand}
                    </span>
                    <span className="font-display block text-[22px] leading-tight font-semibold">
                      {r.name}
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-2">
                      <StatusBadge status={r.status} />
                      <span className="text-[14px] font-medium tabular-nums">
                        {formatRupiah(r.sellingPrice)}
                      </span>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          {pageCount > 1 ? (
            <nav aria-label="Halaman" className="mt-8 flex items-center justify-between gap-3">
              {f.page > 1 ? (
                <Link
                  href={href({ ...f, page: f.page - 1 })}
                  className="rounded-pill border-line-strong inline-flex h-11 items-center border px-5 text-[13px] font-semibold"
                >
                  Sebelumnya
                </Link>
              ) : (
                <span />
              )}
              <span className="text-muted text-[13px]">
                Halaman {f.page} dari {pageCount} · {ADMIN_PAGE_SIZE} per halaman
              </span>
              {f.page < pageCount ? (
                <Link
                  href={href({ ...f, page: f.page + 1 })}
                  className="rounded-pill border-line-strong inline-flex h-11 items-center border px-5 text-[13px] font-semibold"
                >
                  Berikutnya
                </Link>
              ) : (
                <span />
              )}
            </nav>
          ) : null}
        </>
      )}
    </>
  );
}
