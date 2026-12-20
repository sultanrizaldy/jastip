"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { StatusBadge } from "@/components/admin/status-badge";
import { ProductImage } from "@/components/catalog/product-image";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { applyBulk, undoBulk } from "@/lib/actions/bulk";
import { previewPriceOp, type PriceOp } from "@/lib/admin/bulk";
import type { AdminProductRow } from "@/lib/admin/products";
import { formatRupiah } from "@/lib/format";
import { PRODUCT_STATUSES } from "@/lib/schemas/product";

const dateFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

/** Daftar produk dengan pilihan baris, aksi massal, dan pratinjau perubahan harga sebelum diterapkan. */
export function BulkProductList({ rows }: { rows: AdminProductRow[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [panel, setPanel] = useState<"status" | "price" | null>(null);
  const [status, setStatus] = useState<(typeof PRODUCT_STATUSES)[number]>("available");
  const [op, setOp] = useState<PriceOp>({ mode: "percent", direction: "up", amount: 10 });
  const [busy, setBusy] = useState(false);

  const chosen = rows.filter((r) => selected.has(r.id));
  const allOnPage = rows.length > 0 && chosen.length === rows.length;
  const preview = useMemo(
    () => (panel === "price" ? previewPriceOp(chosen, op) : []),
    [panel, chosen, op],
  );
  const warned = preview.filter((p) => p.warn).length;

  const toggle = (id: string) =>
    setSelected((cur) => {
      const next = new Set(cur);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  async function run(payload: unknown, label: string) {
    setBusy(true);
    const res = await applyBulk([...selected], payload).catch(() => null);
    setBusy(false);
    if (!res) return toast("Belum bisa menghubungi server.");
    if (!res.ok) return toast(res.error);
    setPanel(null);
    setSelected(new Set());
    router.refresh();
    toast(`${label}: ${res.data.changed} produk`, {
      label: "Batalkan",
      onClick: async () => {
        const undone = await undoBulk(res.data.undo);
        toast(undone.ok ? "Dibatalkan" : undone.error);
        router.refresh();
      },
    });
  }

  const check = (r: AdminProductRow) => (
    <input
      type="checkbox"
      checked={selected.has(r.id)}
      onChange={() => toggle(r.id)}
      aria-label={`Pilih ${r.brand} ${r.name}`}
      className="accent-ink size-5"
    />
  );

  return (
    <>
      {chosen.length > 0 ? (
        <section
          aria-label="Aksi massal"
          className="bg-ink sticky top-2 z-20 mb-4 rounded-lg p-4 text-white"
        >
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-[14px] font-semibold">{chosen.length} dipilih</p>
            <Button
              size="sm"
              variant="onDark"
              onClick={() => setPanel(panel === "status" ? null : "status")}
            >
              Ubah status
            </Button>
            <Button
              size="sm"
              variant="onDark"
              onClick={() => setPanel(panel === "price" ? null : "price")}
            >
              Ubah harga
            </Button>
            <button
              type="button"
              onClick={() => setSelected(new Set())}
              className="ml-auto inline-flex min-h-11 items-center text-[13px] underline underline-offset-4"
            >
              Batal pilih
            </button>
          </div>

          {panel === "status" ? (
            <div className="text-ink mt-4 flex flex-wrap items-end gap-3">
              <label className="text-[13px] text-white">
                Status baru
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as typeof status)}
                  className="text-ink mt-1 block h-11 rounded-sm bg-white px-3"
                >
                  {PRODUCT_STATUSES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <Button
                size="sm"
                variant="accent"
                loading={busy}
                loadingLabel="Menerapkan…"
                onClick={() => void run({ kind: "status", status }, "Status diubah")}
              >
                Terapkan ke {chosen.length} produk
              </Button>
            </div>
          ) : null}

          {panel === "price" ? (
            <div className="mt-4 space-y-4">
              <div className="flex flex-wrap items-end gap-3 text-[13px]">
                <label>
                  Jenis
                  <select
                    value={op.mode}
                    onChange={(e) => setOp({ ...op, mode: e.target.value as PriceOp["mode"] })}
                    className="text-ink mt-1 block h-11 rounded-sm bg-white px-3"
                  >
                    <option value="percent">Persen</option>
                    <option value="rupiah">Rupiah</option>
                  </select>
                </label>
                <label>
                  Arah
                  <select
                    value={op.direction}
                    onChange={(e) =>
                      setOp({ ...op, direction: e.target.value as PriceOp["direction"] })
                    }
                    className="text-ink mt-1 block h-11 rounded-sm bg-white px-3"
                  >
                    <option value="up">Naik</option>
                    <option value="down">Turun</option>
                  </select>
                </label>
                <label>
                  Jumlah
                  <input
                    type="number"
                    min={1}
                    value={op.amount}
                    onChange={(e) =>
                      setOp({ ...op, amount: Math.max(1, Math.floor(Number(e.target.value) || 1)) })
                    }
                    className="text-ink mt-1 block h-11 w-28 rounded-sm bg-white px-3"
                  />
                </label>
              </div>
              <div
                className="text-ink max-h-56 overflow-auto rounded-md bg-white p-3"
                aria-label="Pratinjau perubahan harga"
              >
                <table className="w-full text-[13px]">
                  <thead>
                    <tr className="text-muted text-left">
                      <th className="py-1">Produk</th>
                      <th className="py-1 text-right">Lama</th>
                      <th className="py-1 text-right">Baru</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.map((p) => (
                      <tr key={p.id}>
                        <td className="py-1 pr-2">{p.name}</td>
                        <td className="py-1 text-right tabular-nums">{formatRupiah(p.from)}</td>
                        <td
                          className={`py-1 text-right tabular-nums ${p.warn ? "text-rasp font-bold" : ""}`}
                        >
                          {formatRupiah(p.to)} ({p.changePct > 0 ? "+" : ""}
                          {p.changePct}%)
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {warned > 0 ? (
                <p role="status" className="bg-butter text-ink rounded-md p-3 text-[13px]">
                  {warned} produk berubah lebih dari 50% atau jadi Rp0. Cek pratinjau sebelum
                  menerapkan.
                </p>
              ) : null}
              <Button
                size="sm"
                variant="accent"
                loading={busy}
                loadingLabel="Menerapkan…"
                onClick={() => void run({ kind: "price", ...op }, "Harga diubah")}
              >
                Terapkan ke {chosen.length} produk
              </Button>
              <p className="text-[12px] opacity-80">
                Bisa dibatalkan 10 detik setelah diterapkan. Harga dihitung ulang di server.
              </p>
            </div>
          ) : null}
        </section>
      ) : null}

      <table className="hidden w-full text-left text-[14px] md:table">
        <caption className="sr-only">Daftar produk</caption>
        <thead>
          <tr className="border-line text-muted border-b text-[12px] tracking-[0.08em] uppercase">
            <th className="w-10 py-3">
              <input
                type="checkbox"
                checked={allOnPage}
                onChange={() => setSelected(allOnPage ? new Set() : new Set(rows.map((r) => r.id)))}
                aria-label="Pilih semua di halaman ini"
                className="accent-ink size-5"
              />
            </th>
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
              <td className="py-3">{check(r)}</td>
              <td className="py-3 pr-3">
                <Link href={`/admin/produk/${r.id}`} className="flex items-center gap-3">
                  <span className="bg-bone relative block h-14 w-11 shrink-0 overflow-hidden rounded-sm">
                    {r.coverPath ? <ProductImage path={r.coverPath} alt="" sizes="44px" /> : null}
                  </span>
                  <span>
                    <span className="text-muted block text-[11px] font-bold tracking-[0.1em] uppercase">
                      {r.brand}
                    </span>
                    <span className="font-semibold">{r.name}</span>
                    {r.color ? <span className="text-muted"> · {r.color}</span> : null}
                    {r.imageCount === 0 ? (
                      <span className="text-rasp ml-2 text-[12px] font-semibold">tanpa foto</span>
                    ) : null}
                  </span>
                </Link>
              </td>
              <td className="py-3 pr-3">{r.category}</td>
              <td className="py-3 pr-3 text-right tabular-nums">{formatRupiah(r.sellingPrice)}</td>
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
          <li key={r.id} className="border-line flex items-start gap-3 rounded-lg border p-3">
            <span className="pt-1">{check(r)}</span>
            <Link href={`/admin/produk/${r.id}`} className="flex min-w-0 flex-1 gap-3">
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
    </>
  );
}
