"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import { SelectField, TextField } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import {
  deletePromotion,
  previewPromotion,
  savePromotion,
  togglePromotion,
} from "@/lib/actions/promotions";
import { fromLocalInput, toLocalInput } from "@/lib/admin/marketing-fields";
import type { AdminPromotion, PromoStatus } from "@/lib/admin/promotions";
import { formatRupiah } from "@/lib/format";
import type { PromotionImpact } from "@/lib/promotions";

export interface ScopeOptions {
  brand: { id: string; label: string }[];
  category: { id: string; label: string }[];
  collection: { id: string; label: string }[];
  product: { id: string; label: string }[];
}

const STATUS: Record<PromoStatus, { label: string; cls: string }> = {
  live: { label: "Tayang", cls: "bg-ink text-white" },
  scheduled: { label: "Terjadwal", cls: "bg-lav text-ink" },
  ended: { label: "Selesai", cls: "bg-bone text-muted" },
  off: { label: "Nonaktif", cls: "bg-bone text-ink" },
};

const SCOPE_LABEL = {
  all: "Semua barang",
  brand: "Brand tertentu",
  category: "Kategori tertentu",
  collection: "Koleksi tertentu",
  product: "Barang tertentu",
} as const;

interface Draft {
  name: string;
  kind: "price_percent_off" | "price_amount_off";
  value: string;
  scope: keyof typeof SCOPE_LABEL;
  scopeIds: string[];
  priority: string;
  stackable: boolean;
  isActive: boolean;
  startsAt: string;
  endsAt: string;
}
const blank: Draft = {
  name: "",
  kind: "price_percent_off",
  value: "10",
  scope: "all",
  scopeIds: [],
  priority: "100",
  stackable: false,
  isActive: false,
  startsAt: "",
  endsAt: "",
};

const payload = (d: Draft) => ({
  ...d,
  value: Number(d.value),
  priority: Number(d.priority),
  startsAt: fromLocalInput(d.startsAt),
  endsAt: fromLocalInput(d.endsAt),
});

const describe = (p: Pick<AdminPromotion, "kind" | "value">) =>
  p.kind === "price_percent_off" ? `Potongan ${p.value}%` : `Potongan ${formatRupiah(p.value)}`;

/** Editor promosi potongan harga (A9). Hasilnya dihitung ulang di server pada setiap pembacaan harga. */
export function PromotionsManager({
  rows,
  options,
}: {
  rows: AdminPromotion[];
  options: ScopeOptions;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(blank);
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [impact, setImpact] = useState<PromotionImpact | null>(null);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setImpact(null);
    setDraft((d) => ({ ...d, [k]: v }));
  };
  const err = (f: keyof Draft) => (error?.field === f ? error.message : undefined);

  function open(row: AdminPromotion | null) {
    setError(null);
    setImpact(null);
    setDraft(
      row && (row.kind === "price_percent_off" || row.kind === "price_amount_off")
        ? {
            name: row.name,
            kind: row.kind,
            value: String(row.value),
            scope: row.scope,
            scopeIds: row.scopeIds,
            priority: String(row.priority),
            stackable: row.stackable,
            isActive: row.isActive,
            startsAt: toLocalInput(row.startsAt),
            endsAt: toLocalInput(row.endsAt),
          }
        : blank,
    );
    setEditing(row ? row.id : "new");
  }

  async function check() {
    setBusy(true);
    setError(null);
    const res = await previewPromotion(editing === "new" ? null : editing, payload(draft)).catch(
      () => null,
    );
    setBusy(false);
    if (!res) return setError({ message: "Belum bisa menghubungi server." });
    if (!res.ok) return setError({ field: res.field, message: res.error });
    setImpact(res.data);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await savePromotion(editing === "new" ? null : editing, payload(draft)).catch(
      () => null,
    );
    setBusy(false);
    if (!res) return setError({ message: "Belum bisa menghubungi server." });
    if (!res.ok) return setError({ field: res.field, message: res.error });
    toast("Tersimpan");
    setEditing(null);
    router.refresh();
  }

  async function toggle(r: AdminPromotion) {
    const res = await togglePromotion(r.id, !r.isActive).catch(() => null);
    if (!res) return toast("Belum bisa menghubungi server.");
    if (!res.ok) return toast(res.error);
    toast(r.isActive ? "Dinonaktifkan" : "Diaktifkan");
    router.refresh();
  }

  async function remove(r: AdminPromotion) {
    if (!window.confirm(`Hapus promosi "${r.name}"?`)) return;
    const res = await deletePromotion(r.id).catch(() => null);
    if (!res) return toast("Belum bisa menghubungi server.");
    if (!res.ok) return toast(res.error);
    toast("Terhapus");
    router.refresh();
  }

  const items = draft.scope === "all" ? [] : options[draft.scope];

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => open(null)}>Tambah promosi</Button>
      </div>
      {rows.length === 0 ? (
        <EmptyState
          title="Belum ada"
          accent="promosi"
          action={<Button onClick={() => open(null)}>Tambah promosi</Button>}
        >
          Promosi memotong harga barang tanpa mengubah harga dasarnya, dan berhenti sendiri saat
          jadwalnya habis.
        </EmptyState>
      ) : (
        <ul className="divide-line border-line divide-y border-y">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1 basis-56">
                <p className="truncate text-[15px] font-semibold">{r.name}</p>
                <p className="text-muted text-[12px]">
                  {describe(r)} · {SCOPE_LABEL[r.scope]}
                  {r.scope !== "all" ? ` (${r.scopeIds.length})` : ""} · prioritas {r.priority}
                  {r.stackable ? " · bisa ditumpuk" : ""}
                </p>
              </div>
              <span
                className={`rounded-pill px-3 py-1 text-[12px] font-semibold ${STATUS[r.status].cls}`}
              >
                {STATUS[r.status].label}
              </span>
              <Button variant="outline" size="sm" onClick={() => toggle(r)}>
                {r.isActive ? "Hentikan" : "Tayangkan"}
              </Button>
              <Button variant="outline" size="sm" onClick={() => open(r)}>
                Ubah
              </Button>
              <Button variant="outline" size="sm" onClick={() => remove(r)}>
                Hapus
              </Button>
            </li>
          ))}
        </ul>
      )}

      <Sheet
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={editing === "new" ? "Tambah promosi" : "Ubah promosi"}
      >
        <form onSubmit={submit} className="flex flex-col gap-4 p-5">
          <TextField
            label="Nama promosi"
            value={draft.name}
            maxLength={80}
            required
            hint="Hanya terlihat di admin."
            error={err("name")}
            onChange={(e) => set("name", e.target.value)}
          />
          <SelectField
            label="Jenis potongan"
            value={draft.kind}
            error={err("kind")}
            onChange={(e) => set("kind", e.target.value as Draft["kind"])}
          >
            <option value="price_percent_off">Persen dari harga</option>
            <option value="price_amount_off">Nominal rupiah</option>
          </SelectField>
          <TextField
            label={draft.kind === "price_percent_off" ? "Potongan (%)" : "Potongan (Rp)"}
            type="number"
            inputMode="numeric"
            min={1}
            value={draft.value}
            hint={
              draft.kind === "price_percent_off"
                ? "1 sampai 90. Hasilnya dibulatkan ke Rp1.000 terdekat."
                : "Minimal Rp1.000. Harga tidak turun di bawah Rp1.000."
            }
            error={err("value")}
            onChange={(e) => set("value", e.target.value)}
          />
          <SelectField
            label="Berlaku untuk"
            value={draft.scope}
            error={err("scope")}
            onChange={(e) => {
              setImpact(null);
              setDraft((d) => ({
                ...d,
                scope: e.target.value as Draft["scope"],
                scopeIds: [],
              }));
            }}
          >
            {Object.entries(SCOPE_LABEL).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </SelectField>
          {draft.scope !== "all" ? (
            <fieldset className="border-line max-h-56 overflow-y-auto rounded-[16px] border p-3">
              <legend className="px-1 text-[13px] font-semibold">
                Pilih ({draft.scopeIds.length})
              </legend>
              {items.length === 0 ? (
                <p className="text-muted text-[13px]">Belum ada pilihan.</p>
              ) : (
                <div className="flex flex-col">
                  {items.map((o) => (
                    <Checkbox
                      key={o.id}
                      label={o.label}
                      checked={draft.scopeIds.includes(o.id)}
                      onChange={(e) =>
                        set(
                          "scopeIds",
                          e.target.checked
                            ? [...draft.scopeIds, o.id]
                            : draft.scopeIds.filter((x) => x !== o.id),
                        )
                      }
                    />
                  ))}
                </div>
              )}
              {err("scopeIds") ? (
                <p role="alert" className="text-rasp mt-2 text-[13px] font-semibold">
                  {err("scopeIds")}
                </p>
              ) : null}
            </fieldset>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Mulai (WIB)"
              type="datetime-local"
              value={draft.startsAt}
              hint="Kosong = langsung."
              error={err("startsAt")}
              onChange={(e) => set("startsAt", e.target.value)}
            />
            <TextField
              label="Berakhir (WIB)"
              type="datetime-local"
              value={draft.endsAt}
              hint="Kosong = tanpa batas."
              error={err("endsAt")}
              onChange={(e) => set("endsAt", e.target.value)}
            />
          </div>
          <TextField
            label="Prioritas"
            type="number"
            min={1}
            value={draft.priority}
            hint="Angka kecil didahulukan saat ada promosi lain di barang yang sama."
            error={err("priority")}
            onChange={(e) => set("priority", e.target.value)}
          />
          <Checkbox
            label="Boleh ditumpuk dengan promosi lain"
            checked={draft.stackable}
            onChange={(e) => set("stackable", e.target.checked)}
          />
          <Checkbox
            label="Aktif"
            checked={draft.isActive}
            onChange={(e) => set("isActive", e.target.checked)}
          />

          <div
            aria-live="polite"
            className="bg-bone rounded-[16px] p-4 text-[13px] leading-relaxed"
          >
            {impact ? (
              <>
                <p className="font-semibold">Mempengaruhi {impact.count} barang.</p>
                {impact.example ? (
                  <p className="text-muted">
                    Contoh: {impact.example.name}, {formatRupiah(impact.example.before)} →{" "}
                    {formatRupiah(impact.example.after)}
                  </p>
                ) : null}
                {impact.overlaps.length > 0 ? (
                  <p className="mt-1 font-semibold">
                    Tabrakan dengan: {impact.overlaps.join(", ")}.{" "}
                    {draft.stackable
                      ? "Potongan akan ditumpuk."
                      : "Tanpa tumpuk, hanya yang memberi harga terendah yang berlaku."}
                  </p>
                ) : null}
              </>
            ) : (
              <p className="text-muted">
                Cek dampak dulu sebelum menayangkan: jumlah barang, contoh harga, dan tabrakan.
              </p>
            )}
          </div>

          {error && !error.field ? (
            <p role="alert" className="text-rasp text-[13px] font-semibold">
              {error.message}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-3 pt-2">
            <Button type="submit" disabled={busy}>
              {busy ? "Memproses…" : "Simpan"}
            </Button>
            <Button type="button" variant="outline" disabled={busy} onClick={check}>
              Cek dampak
            </Button>
            <Button type="button" variant="outline" onClick={() => setEditing(null)}>
              Batal
            </Button>
          </div>
        </form>
      </Sheet>
    </>
  );
}
