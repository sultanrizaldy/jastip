import type { Metadata } from "next";
import Link from "next/link";
import { BulkProductList } from "@/components/admin/bulk-product-list";
import { PageHead } from "@/components/admin/page-head";
import { SavedViews } from "@/components/admin/saved-views";
import { STATUS_LABELS } from "@/components/admin/status-badge";
import { EmptyState } from "@/components/states/empty-state";
import { ButtonLink } from "@/components/ui/button";
import { listAdminProducts } from "@/lib/admin/products";
import { listSavedViews } from "@/lib/admin/saved-views";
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

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const f = parseAdminFilters(await searchParams);
  const [{ rows, total, pageCount }, views] = await Promise.all([
    listAdminProducts(f),
    listSavedViews(),
  ]);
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

      <SavedViews
        views={views}
        current={{ q: f.q, status: f.status, issue: f.issue, sort: f.sort }}
        currentQuery={serializeAdminFilters({ ...f, page: 1 })}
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
          <BulkProductList rows={rows} />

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
