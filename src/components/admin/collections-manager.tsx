"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import { SelectField, TextArea, TextField } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { deleteCollection, saveCollection, toggleCollection } from "@/lib/actions/collections";
import type { AdminCollection } from "@/lib/admin/collections";
import { fromLocalInput, toLocalInput } from "@/lib/admin/marketing-fields";
import type { ScheduleStatus } from "@/lib/marketing/schedule";
import { slugify } from "@/lib/format";

export interface Option {
  id: string;
  label: string;
}

const STATUS: Record<ScheduleStatus, { label: string; cls: string }> = {
  live: { label: "Tayang", cls: "bg-ink text-white" },
  scheduled: { label: "Terjadwal", cls: "bg-lav text-ink" },
  ended: { label: "Selesai", cls: "bg-bone text-muted" },
  draft: { label: "Draf", cls: "bg-bone text-ink" },
};

interface Draft {
  title: string;
  slug: string;
  subtitle: string;
  kind: "manual" | "smart";
  productIds: string[];
  brandIds: string[];
  categoryIds: string[];
  priceMax: string;
  minSavePct: string;
  onlyNewDays: string;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  sortOrder: string;
  seoTitle: string;
  seoDescription: string;
}
const blank: Draft = {
  title: "",
  slug: "",
  subtitle: "",
  kind: "manual",
  productIds: [],
  brandIds: [],
  categoryIds: [],
  priceMax: "",
  minSavePct: "",
  onlyNewDays: "",
  startsAt: "",
  endsAt: "",
  isActive: false,
  sortOrder: "0",
  seoTitle: "",
  seoDescription: "",
};

function Picker({
  legend,
  options,
  value,
  onChange,
  filterable,
  error,
}: {
  legend: string;
  options: Option[];
  value: string[];
  onChange: (v: string[]) => void;
  filterable?: boolean;
  error?: string;
}) {
  const [q, setQ] = useState("");
  const shown = useMemo(
    () => options.filter((o) => o.label.toLowerCase().includes(q.trim().toLowerCase())),
    [options, q],
  );
  return (
    <fieldset className="border-line rounded-[16px] border p-3">
      <legend className="px-1 text-[13px] font-semibold">
        {legend} ({value.length})
      </legend>
      {filterable ? (
        <TextField label="Cari" value={q} className="mb-2" onChange={(e) => setQ(e.target.value)} />
      ) : null}
      <div className="flex max-h-52 flex-col overflow-y-auto">
        {shown.map((o) => (
          <Checkbox
            key={o.id}
            label={o.label}
            checked={value.includes(o.id)}
            onChange={(e) =>
              onChange(e.target.checked ? [...value, o.id] : value.filter((x) => x !== o.id))
            }
          />
        ))}
        {shown.length === 0 ? <p className="text-muted text-[13px]">Tidak ada hasil.</p> : null}
      </div>
      {error ? (
        <p role="alert" className="text-rasp mt-2 text-[13px] font-semibold">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

const payload = (d: Draft) => ({
  ...d,
  sortOrder: Number(d.sortOrder),
  startsAt: fromLocalInput(d.startsAt),
  endsAt: fromLocalInput(d.endsAt),
});

/** Editor koleksi kampanye (A9): manual (pilih barang) atau pintar (aturan). Upload sampul menyusul. */
export function CollectionsManager({
  rows,
  brands,
  categories,
  products,
}: {
  rows: AdminCollection[];
  brands: Option[];
  categories: Option[];
  products: Option[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(blank);
  const [slugTouched, setSlugTouched] = useState(false);
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const err = (f: keyof Draft) => (error?.field === f ? error.message : undefined);

  function open(row: AdminCollection | null) {
    setError(null);
    setSlugTouched(Boolean(row));
    setDraft(
      row
        ? {
            title: row.title,
            slug: row.slug,
            subtitle: row.subtitle ?? "",
            kind: row.kind,
            productIds: row.productIds,
            brandIds: row.rule.brand_ids ?? [],
            categoryIds: row.rule.category_ids ?? [],
            priceMax: row.rule.price_max ? String(row.rule.price_max) : "",
            minSavePct: row.rule.min_save_pct ? String(row.rule.min_save_pct) : "",
            onlyNewDays: row.rule.only_new_days ? String(row.rule.only_new_days) : "",
            startsAt: toLocalInput(row.startsAt),
            endsAt: toLocalInput(row.endsAt),
            isActive: row.isActive,
            sortOrder: String(row.sortOrder),
            seoTitle: row.seoTitle ?? "",
            seoDescription: row.seoDescription ?? "",
          }
        : blank,
    );
    setEditing(row ? row.id : "new");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await saveCollection(editing === "new" ? null : editing, payload(draft)).catch(
      () => null,
    );
    setBusy(false);
    if (!res) return setError({ message: "Belum bisa menghubungi server." });
    if (!res.ok) return setError({ field: res.field, message: res.error });
    toast("Tersimpan");
    setEditing(null);
    router.refresh();
  }

  async function toggle(r: AdminCollection) {
    const res = await toggleCollection(r.id, !r.isActive).catch(() => null);
    if (!res) return toast("Belum bisa menghubungi server.");
    if (!res.ok) return toast(res.error);
    toast(r.isActive ? "Dihentikan" : "Ditayangkan");
    router.refresh();
  }

  async function remove(r: AdminCollection) {
    if (!window.confirm(`Hapus koleksi "${r.title}"?`)) return;
    const res = await deleteCollection(r.id).catch(() => null);
    if (!res) return toast("Belum bisa menghubungi server.");
    if (!res.ok) return toast(res.error);
    toast("Terhapus");
    router.refresh();
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => open(null)}>Tambah koleksi</Button>
      </div>
      {rows.length === 0 ? (
        <EmptyState
          title="Belum ada"
          accent="koleksi"
          action={<Button onClick={() => open(null)}>Tambah koleksi</Button>}
        >
          Koleksi mengelompokkan barang untuk satu kampanye, dengan halaman sendiri di /koleksi.
        </EmptyState>
      ) : (
        <ul className="divide-line border-line divide-y border-y">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1 basis-56">
                <p className="truncate text-[15px] font-semibold">{r.title}</p>
                <p className="text-muted text-[12px]">
                  /koleksi/{r.slug} ·{" "}
                  {r.kind === "manual"
                    ? `${r.productIds.length} barang pilihan`
                    : "Aturan otomatis"}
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
        title={editing === "new" ? "Tambah koleksi" : "Ubah koleksi"}
      >
        <form onSubmit={submit} className="flex flex-col gap-4 p-5">
          <TextField
            label="Judul"
            value={draft.title}
            maxLength={60}
            required
            error={err("title")}
            onChange={(e) => {
              const title = e.target.value;
              setDraft((d) => ({ ...d, title, slug: slugTouched ? d.slug : slugify(title) }));
            }}
          />
          <TextField
            label="Slug"
            value={draft.slug}
            hint="Alamat halaman: /koleksi/slug"
            error={err("slug")}
            onChange={(e) => {
              setSlugTouched(true);
              set("slug", e.target.value);
            }}
          />
          <TextField
            label="Subjudul"
            value={draft.subtitle}
            maxLength={140}
            error={err("subtitle")}
            onChange={(e) => set("subtitle", e.target.value)}
          />
          <SelectField
            label="Cara memilih barang"
            value={draft.kind}
            onChange={(e) => set("kind", e.target.value as Draft["kind"])}
          >
            <option value="manual">Manual: saya pilih barangnya</option>
            <option value="smart">Pintar: berdasarkan aturan</option>
          </SelectField>

          {draft.kind === "manual" ? (
            <Picker
              legend="Barang"
              options={products}
              value={draft.productIds}
              filterable
              error={err("productIds")}
              onChange={(v) => set("productIds", v)}
            />
          ) : (
            <>
              <Picker
                legend="Brand"
                options={brands}
                value={draft.brandIds}
                error={err("brandIds")}
                onChange={(v) => set("brandIds", v)}
              />
              <Picker
                legend="Kategori"
                options={categories}
                value={draft.categoryIds}
                onChange={(v) => set("categoryIds", v)}
              />
              <div className="grid gap-4 sm:grid-cols-3">
                <TextField
                  label="Harga maksimal (Rp)"
                  type="number"
                  inputMode="numeric"
                  value={draft.priceMax}
                  error={err("priceMax")}
                  onChange={(e) => set("priceMax", e.target.value)}
                />
                <TextField
                  label="Hemat minimal (%)"
                  type="number"
                  inputMode="numeric"
                  value={draft.minSavePct}
                  error={err("minSavePct")}
                  onChange={(e) => set("minSavePct", e.target.value)}
                />
                <TextField
                  label="Baru (hari)"
                  type="number"
                  inputMode="numeric"
                  value={draft.onlyNewDays}
                  error={err("onlyNewDays")}
                  onChange={(e) => set("onlyNewDays", e.target.value)}
                />
              </div>
            </>
          )}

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
            label="Urutan"
            type="number"
            min={0}
            value={draft.sortOrder}
            error={err("sortOrder")}
            onChange={(e) => set("sortOrder", e.target.value)}
          />
          <TextField
            label="Judul SEO"
            value={draft.seoTitle}
            maxLength={70}
            error={err("seoTitle")}
            onChange={(e) => set("seoTitle", e.target.value)}
          />
          <TextArea
            label="Deskripsi SEO"
            value={draft.seoDescription}
            maxLength={160}
            rows={3}
            error={err("seoDescription")}
            onChange={(e) => set("seoDescription", e.target.value)}
          />
          <Checkbox
            label="Tayangkan"
            checked={draft.isActive}
            onChange={(e) => set("isActive", e.target.checked)}
          />
          {error && !error.field ? (
            <p role="alert" className="text-rasp text-[13px] font-semibold">
              {error.message}
            </p>
          ) : null}
          <div className="flex gap-3 pt-2">
            <Button type="submit" disabled={busy}>
              {busy ? "Menyimpan…" : "Simpan"}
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
