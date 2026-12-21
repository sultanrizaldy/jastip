"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ProductImage } from "@/components/catalog/product-image";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import { SelectField, TextArea, TextField } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { deleteModule, moveModule, saveModule, toggleModule } from "@/lib/actions/marketing";
import { compressImage } from "@/lib/admin/compress";
import type { AdminModule } from "@/lib/admin/marketing";
import {
  MODULE_FIELDS,
  MODULE_LABELS,
  MODULE_LIMITS,
  SCHEDULE_FIELDS,
  fromLocalInput,
  type Field,
  type ModuleKind,
} from "@/lib/admin/marketing-fields";
import type { ScheduleStatus } from "@/lib/marketing/schedule";
import { requestUploadTarget } from "@/lib/actions/storage";
import { uploadToTarget } from "@/lib/storage/upload";

const STATUS: Record<ScheduleStatus, { label: string; cls: string }> = {
  live: { label: "Tayang", cls: "bg-ink text-white" },
  scheduled: { label: "Terjadwal", cls: "bg-lav text-ink" },
  ended: { label: "Selesai", cls: "bg-bone text-muted" },
  draft: { label: "Draf", cls: "bg-bone text-ink" },
};

type Values = Record<string, string | boolean>;

/** Unggah foto modul ke bucket marketing-assets, dikecilkan di perangkat dulu. */
function ImageField({
  field,
  kind,
  value,
  error,
  onChange,
}: {
  field: Field;
  kind: ModuleKind;
  value: string;
  error?: string;
  onChange: (path: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  async function pick(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      const { blob } = await compressImage(file, 1600);
      const ticket = await requestUploadTarget({ kind: "marketing", module: kind });
      if (!ticket.ok) throw new Error(ticket.error);
      await uploadToTarget(ticket.data.target, blob);
      onChange(ticket.data.target.path);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Unggahan gagal.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-[11px] font-bold tracking-[0.14em] uppercase">{field.label}</p>
      <div className="flex items-center gap-3">
        <div className="bg-bone relative size-16 shrink-0 overflow-hidden rounded-md">
          {value ? (
            <ProductImage
              path={value}
              alt=""
              sizes="64px"
              bucket="marketing-assets"
              className="object-cover"
            />
          ) : null}
        </div>
        <input
          ref={input}
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label={`Pilih ${field.label.toLowerCase()}`}
          onChange={(e) => void pick(e.target.files?.[0])}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          {busy ? "Mengunggah…" : value ? "Ganti foto" : "Pilih foto"}
        </Button>
        {value ? (
          <Button type="button" variant="outline" size="sm" onClick={() => onChange("")}>
            Hapus
          </Button>
        ) : null}
      </div>
      {error ? <p className="text-rasp text-[12px] font-semibold">{error}</p> : null}
    </div>
  );
}

/** Daftar dan form satu jenis modul marketing (ADMIN 8). Tayang, jadwal, urutan, dan hapus dalam satu layar. */
export function MarketingManager({
  kind,
  rows,
  products,
}: {
  kind: ModuleKind;
  rows: AdminModule[];
  products: { id: string; name: string }[];
}) {
  const router = useRouter();
  const label = MODULE_LABELS[kind];
  const fields = [...MODULE_FIELDS[kind], ...SCHEDULE_FIELDS];
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [draft, setDraft] = useState<Values>({});
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const blank = (): Values => {
    const v: Values = {};
    for (const f of fields) v[f.key] = f.type === "checkbox" ? f.key === "dismissible" : "";
    for (const f of fields)
      if (f.type === "select" && f.required && f.options[0]) v[f.key] = f.options[0].value;
    if (kind === "hero") v.tabLabel = "Sale";
    return v;
  };

  function open(row: AdminModule | null) {
    setError(null);
    setDraft(row ? { ...row.values } : blank());
    setEditing(row ? row.id : "new");
  }
  const set = (k: string, v: string | boolean) => setDraft((d) => ({ ...d, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const payload: Record<string, unknown> = {};
    for (const f of fields) {
      const v = draft[f.key];
      payload[f.key] = f.type === "datetime" ? (fromLocalInput(String(v ?? "")) ?? "") : v;
    }
    const res = await saveModule(kind, editing === "new" ? null : editing, payload).catch(
      () => null,
    );
    setBusy(false);
    if (!res) return setError({ message: "Belum bisa menghubungi server." });
    if (!res.ok) return setError({ field: res.field, message: res.error });
    toast("Tersimpan");
    setEditing(null);
    router.refresh();
  }

  async function run(action: () => Promise<{ ok: boolean; error?: string }>, ok?: string) {
    const res = await action().catch(() => null);
    if (!res) return toast("Belum bisa menghubungi server.");
    if (!res.ok) return toast(res.error ?? "Gagal.");
    if (ok) toast(ok);
    router.refresh();
  }

  const liveCount = rows.filter((r) => r.status === "live").length;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted text-[13px]">
          {label.hint} <b className="text-ink">{liveCount}</b> dari {MODULE_LIMITS[kind]} sedang
          tayang.
        </p>
        <Button onClick={() => open(null)}>Tambah {label.singular}</Button>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="Belum ada"
          accent={label.singular}
          action={<Button onClick={() => open(null)}>Tambah {label.singular}</Button>}
        >
          Yang kamu buat di sini muncul di situs begitu statusnya Tayang.
        </EmptyState>
      ) : (
        <ul className="divide-line border-line divide-y border-y">
          {rows.map((r, i) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1 basis-56">
                <p className="truncate text-[15px] font-semibold">{r.title}</p>
                <p className="text-muted truncate text-[12px]">
                  {[
                    r.subtitle,
                    r.startsAt ? `mulai ${r.values.startsAt}` : null,
                    r.endsAt ? `selesai ${r.values.endsAt}` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ") || "Tanpa jadwal"}
                </p>
              </div>
              <span
                className={`rounded-pill px-3 py-1 text-[11px] font-bold tracking-[0.1em] uppercase ${STATUS[r.status].cls}`}
              >
                {STATUS[r.status].label}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  aria-label={`Naikkan ${r.title}`}
                  disabled={i === 0}
                  onClick={() => run(() => moveModule(kind, r.id, "up"))}
                >
                  ↑
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  aria-label={`Turunkan ${r.title}`}
                  disabled={i === rows.length - 1}
                  onClick={() => run(() => moveModule(kind, r.id, "down"))}
                >
                  ↓
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    run(
                      () => toggleModule(kind, r.id, !r.isActive),
                      r.isActive ? "Dihentikan" : "Ditayangkan",
                    )
                  }
                >
                  {r.isActive ? "Hentikan" : "Tayangkan"}
                </Button>
                <Button variant="outline" size="sm" onClick={() => open(r)}>
                  Ubah
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (window.confirm(`Hapus ${label.singular} "${r.title}"?`))
                      void run(() => deleteModule(kind, r.id), "Terhapus");
                  }}
                >
                  Hapus
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Sheet
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={editing === "new" ? `Tambah ${label.singular}` : `Ubah ${label.singular}`}
      >
        <form onSubmit={submit} className="flex flex-col gap-4 p-5">
          {fields.map((f) => {
            const err = error?.field === f.key ? error.message : undefined;
            const v = draft[f.key];
            if (f.type === "checkbox")
              return (
                <Checkbox
                  key={f.key}
                  label={f.label}
                  checked={Boolean(v)}
                  onChange={(e) => set(f.key, e.target.checked)}
                />
              );
            if (f.type === "image")
              return (
                <ImageField
                  key={f.key}
                  field={f}
                  kind={kind}
                  value={String(v ?? "")}
                  error={err}
                  onChange={(p) => set(f.key, p)}
                />
              );
            if (f.type === "select")
              return (
                <SelectField
                  key={f.key}
                  label={f.label}
                  value={String(v ?? "")}
                  error={err}
                  onChange={(e) => set(f.key, e.target.value)}
                >
                  {f.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </SelectField>
              );
            if (f.type === "product")
              return (
                <SelectField
                  key={f.key}
                  label={f.label}
                  value={String(v ?? "")}
                  error={err}
                  onChange={(e) => set(f.key, e.target.value)}
                >
                  <option value="">Tidak ada</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </SelectField>
              );
            if (f.type === "textarea")
              return (
                <TextArea
                  key={f.key}
                  label={f.label}
                  value={String(v ?? "")}
                  maxLength={f.max}
                  hint={f.help}
                  error={err}
                  onChange={(e) => set(f.key, e.target.value)}
                />
              );
            return (
              <TextField
                key={f.key}
                label={f.label}
                type={f.type === "datetime" ? "datetime-local" : "text"}
                value={String(v ?? "")}
                maxLength={f.type === "text" ? f.max : undefined}
                required={f.required}
                hint={f.type === "datetime" ? "Waktu Jakarta (WIB)." : f.help}
                error={err}
                onChange={(e) => set(f.key, e.target.value)}
              />
            );
          })}
          {error && !fields.some((f) => f.key === error.field) ? (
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
