"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { SelectField, TextField } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { closeBatch, openBatch, saveBatch } from "@/lib/actions/admin-f3";
import { fromLocalInput, toLocalInput } from "@/lib/admin/marketing-fields";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import { formatWhen } from "@/lib/orders/format-date";
import { BATCH_LABEL, type AdminBatch, type BatchStatus } from "@/lib/orders/admin-types";

const CHIP: Record<BatchStatus, string> = {
  open: "bg-ink text-white",
  planned: "bg-lav text-ink",
  closed: "bg-butter text-ink",
  done: "bg-bone text-muted",
};

interface Draft {
  name: string;
  status: BatchStatus;
  opensAt: string;
  closesAt: string;
  visitDate: string;
  note: string;
}
const blank: Draft = {
  name: "",
  status: "planned",
  opensAt: "",
  closesAt: "",
  visitDate: "",
  note: "",
};

const FILTERS: { key: "all" | BatchStatus; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "open", label: "Terbuka" },
  { key: "planned", label: "Direncanakan" },
  { key: "done", label: "Selesai" },
];

/** Daftar dan editor batch (O4.1–O4.3). Satu batch terbuka pada satu waktu; database yang menjaganya. */
export function BatchesManager({ rows }: { rows: AdminBatch[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<"all" | BatchStatus>("all");
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(blank);
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [closing, setClosing] = useState<AdminBatch | null>(null);
  const err = (f: keyof Draft) => (error?.field === f ? error.message : undefined);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const shown = rows.filter((r) => filter === "all" || r.status === filter);

  function open(row: AdminBatch | null) {
    setError(null);
    setDraft(
      row
        ? {
            name: row.name,
            status: row.status,
            opensAt: toLocalInput(row.opensAt),
            closesAt: toLocalInput(row.closesAt),
            visitDate: row.visitDate ?? "",
            note: row.note ?? "",
          }
        : blank,
    );
    setEditing(row ? row.id : "new");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await saveBatch(editing === "new" ? null : editing, {
      name: draft.name,
      status: draft.status,
      opensAt: fromLocalInput(draft.opensAt) ?? "",
      closesAt: fromLocalInput(draft.closesAt) ?? "",
      visitDate: draft.visitDate || null,
      note: draft.note || null,
    }).catch(() => null);
    setBusy(false);
    if (!res) return setError({ message: "Belum bisa menghubungi server." });
    if (!res.ok) return setError({ field: res.field, message: res.error });
    toast("Batch tersimpan");
    setEditing(null);
    router.refresh();
  }

  async function runAction(fn: () => Promise<{ ok: boolean; error?: string }>, done: string) {
    setBusy(true);
    const res = await fn().catch(() => null);
    setBusy(false);
    if (!res) return toast("Belum bisa menghubungi server.");
    if (!res.ok) return toast(res.error ?? "Belum tersimpan.");
    toast(done);
    setClosing(null);
    router.refresh();
  }

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter status batch">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              aria-pressed={filter === f.key}
              onClick={() => setFilter(f.key)}
              className={cn(
                "rounded-pill min-h-11 border px-4 text-[12px] font-bold tracking-[0.08em] uppercase",
                filter === f.key ? "border-ink bg-ink text-white" : "border-line-strong bg-white",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
        <Button onClick={() => open(null)}>Batch baru</Button>
      </div>

      {shown.length === 0 ? (
        <EmptyState
          title="Belum ada"
          accent="batch"
          action={<Button onClick={() => open(null)}>Batch baru</Button>}
        >
          Batch adalah periode belanja ke JPO. Pesanan baru masuk ke batch yang sedang terbuka.
        </EmptyState>
      ) : (
        <ul className="grid gap-3">
          {shown.map((r) => (
            <li
              key={r.id}
              className="border-line grid gap-3 rounded-lg border bg-white p-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] md:items-center md:gap-6 md:p-5"
            >
              <div className="min-w-0">
                <p className="font-display text-[24px] leading-none font-semibold">{r.name}</p>
                <p className="text-muted mt-1 text-[13px]">
                  {r.status === "open"
                    ? `Tutup ${formatWhen(r.closesAt)}`
                    : r.status === "planned"
                      ? `Buka ${formatWhen(r.opensAt)} · tutup ${formatWhen(r.closesAt)}`
                      : `Ditutup ${formatWhen(r.closesAt)}`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[14px]">
                <span
                  className={cn(
                    "rounded-pill inline-flex h-7 items-center px-3 text-[11px] font-bold tracking-[0.1em] uppercase",
                    CHIP[r.status],
                  )}
                >
                  {BATCH_LABEL[r.status]}
                </span>
                <span className="tabular-nums">{r.orders} pesanan</span>
                <span className="text-muted tabular-nums">{formatRupiah(r.estimate)}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/admin/pesanan/batch/${r.id}`}
                  className="border-line-strong hover:bg-bone rounded-pill inline-flex min-h-11 items-center border px-4 text-[11px] font-bold tracking-[0.14em] uppercase"
                >
                  Daftar belanja
                </Link>
                <Button size="sm" variant="outline" onClick={() => open(r)}>
                  Ubah
                </Button>
                {r.status === "planned" ? (
                  <Button
                    size="sm"
                    onClick={() => runAction(() => openBatch(r.id), "Batch dibuka")}
                  >
                    Buka
                  </Button>
                ) : null}
                {r.status === "open" ? (
                  <Button size="sm" onClick={() => setClosing(r)}>
                    Tutup
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="text-muted mt-4 text-[12px]">
        Hanya satu batch yang boleh terbuka. Pesanan baru masuk ke batch terbuka. Tanpa batch
        terbuka, pembeli melihat pemberitahuan sampai kamu membuka batch.
      </p>

      <Sheet
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={editing === "new" ? "Batch baru" : "Ubah batch"}
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setEditing(null)}>
              Batal
            </Button>
            <Button type="submit" form="batch-form" loading={busy} loadingLabel="Menyimpan…">
              Simpan batch
            </Button>
          </div>
        }
      >
        <form id="batch-form" onSubmit={submit} className="grid gap-4">
          {error && !error.field ? (
            <p role="alert" className="text-rasp text-[14px]">
              {error.message}
            </p>
          ) : null}
          <TextField
            label="Nama batch"
            value={draft.name}
            onChange={(e) => set("name", e.target.value)}
            error={err("name")}
            maxLength={60}
          />
          <SelectField
            label="Status"
            value={draft.status}
            onChange={(e) => set("status", e.target.value as BatchStatus)}
            error={err("status")}
          >
            {(["planned", "open", "closed", "done"] as const).map((s) => (
              <option key={s} value={s}>
                {BATCH_LABEL[s]}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Buka"
            type="datetime-local"
            value={draft.opensAt}
            onChange={(e) => set("opensAt", e.target.value)}
            error={err("opensAt")}
          />
          <TextField
            label="Tutup"
            type="datetime-local"
            value={draft.closesAt}
            onChange={(e) => set("closesAt", e.target.value)}
            error={err("closesAt")}
            hint="Hitung mundur di beranda dan /bio memakai waktu ini."
          />
          <TextField
            label="Tanggal belanja ke JPO (perkiraan)"
            type="date"
            value={draft.visitDate}
            onChange={(e) => set("visitDate", e.target.value)}
            error={err("visitDate")}
          />
          <TextField
            label="Catatan untuk pembeli"
            value={draft.note}
            onChange={(e) => set("note", e.target.value)}
            error={err("note")}
            maxLength={280}
          />
        </form>
      </Sheet>

      <Sheet
        open={closing !== null}
        onOpenChange={(o) => !o && setClosing(null)}
        side="bottom"
        title={closing ? `Tutup ${closing.name}` : "Tutup batch"}
        description="Setelah ditutup, Titipan baru tidak masuk ke batch ini. Pesanan yang sudah masuk tetap diproses."
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setClosing(null)}>
              Batal
            </Button>
            <Button
              loading={busy}
              loadingLabel="Menutup…"
              onClick={() => closing && runAction(() => closeBatch(closing.id), "Batch ditutup")}
            >
              Tutup batch
            </Button>
          </div>
        }
      >
        {closing ? (
          <p className="text-[14px]">
            {closing.orders} pesanan · estimasi <b>{formatRupiah(closing.estimate)}</b>. Buka batch
            berikutnya dari daftar supaya pesanan baru punya tempat.
          </p>
        ) : null}
      </Sheet>
    </>
  );
}
