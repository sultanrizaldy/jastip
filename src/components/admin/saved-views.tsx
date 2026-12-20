"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { deleteView, saveView } from "@/lib/actions/saved-views";
import type { SavedView } from "@/lib/admin/saved-views";
import type { AdminFilters } from "@/lib/schemas/admin-filters";

/** Chip tampilan tersimpan di atas daftar produk, dengan tombol menyimpan filter yang sedang aktif. */
export function SavedViews({
  views,
  current,
  currentQuery,
}: {
  views: SavedView[];
  current: Omit<AdminFilters, "page">;
  /** Query string filter aktif; dipakai untuk menandai chip yang sedang dibuka. */
  currentQuery: string;
}) {
  const router = useRouter();
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const hasFilter = Boolean(current.q || current.status || current.issue);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await saveView(name, current).catch(() => null);
    setBusy(false);
    if (!res) return toast("Belum bisa menghubungi server.");
    if (!res.ok) return toast(res.error);
    toast("Tampilan tersimpan");
    setNaming(false);
    setName("");
    router.refresh();
  }

  async function remove(v: SavedView) {
    const res = await deleteView(v.id).catch(() => null);
    if (!res) return toast("Belum bisa menghubungi server.");
    if (!res.ok) return toast(res.error);
    toast(`Tampilan “${v.name}” dihapus`);
    router.refresh();
  }

  if (views.length === 0 && !hasFilter) return null;

  return (
    <section aria-label="Tampilan tersimpan" className="mb-4 flex flex-wrap items-center gap-2">
      <span className="text-muted text-[11px] font-bold tracking-[0.14em] uppercase">Tampilan</span>
      {views.map((v) => {
        const active = v.query === currentQuery;
        return (
          <span
            key={v.id}
            className={`rounded-pill inline-flex items-center border text-[13px] font-semibold ${active ? "border-ink bg-ink text-white" : "border-line-strong"}`}
          >
            <Link
              href={v.query ? `/admin/produk?${v.query}` : "/admin/produk"}
              aria-current={active ? "page" : undefined}
              className="inline-flex h-11 items-center pr-2 pl-4"
            >
              {v.name}
            </Link>
            <button
              type="button"
              onClick={() => remove(v)}
              aria-label={`Hapus tampilan ${v.name}`}
              className="inline-flex h-11 w-11 items-center justify-center text-[16px]"
            >
              <span aria-hidden="true">×</span>
            </button>
          </span>
        );
      })}
      {hasFilter && !naming ? (
        <Button variant="outline" size="sm" onClick={() => setNaming(true)}>
          Simpan tampilan ini
        </Button>
      ) : null}
      {naming ? (
        <form onSubmit={save} className="flex items-center gap-2">
          <label htmlFor="view-name" className="sr-only">
            Nama tampilan
          </label>
          <input
            id="view-name"
            value={name}
            maxLength={40}
            autoFocus
            required
            placeholder="Nama tampilan"
            onChange={(e) => setName(e.target.value)}
            className="rounded-pill border-line-strong focus-visible:border-ink h-11 border px-4 text-[14px]"
          />
          <Button type="submit" size="sm" loading={busy} loadingLabel="Menyimpan…">
            Simpan
          </Button>
          <Button variant="outline" size="sm" onClick={() => setNaming(false)}>
            Batal
          </Button>
        </form>
      ) : null}
    </section>
  );
}
