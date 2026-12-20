"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import { SelectField, TextField } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { deleteTaxonomy, saveTaxonomy } from "@/lib/actions/taxonomy";
import type { TaxonomyRow } from "@/lib/admin/taxonomy";
import { slugify } from "@/lib/admin/slug";
import {
  TAG_KINDS,
  TAG_KIND_LABELS,
  TAXONOMY_LABELS,
  type TaxonomyKind,
} from "@/lib/schemas/taxonomy";

interface Draft {
  name: string;
  slug: string;
  slugTouched: boolean;
  tenantNote: string;
  isFeatured: boolean;
  parentId: string;
  tagKind: (typeof TAG_KINDS)[number];
}

const blank: Draft = {
  name: "",
  slug: "",
  slugTouched: false,
  tenantNote: "",
  isFeatured: false,
  parentId: "",
  tagKind: "style",
};

/** Daftar dan form brand, kategori, atau tag. Satu pola untuk ketiganya (ADMIN 6, pola A2). */
export function TaxonomyManager({
  kind,
  rows,
  parents,
}: {
  kind: TaxonomyKind;
  rows: TaxonomyRow[];
  parents: { id: string; name: string }[];
}) {
  const router = useRouter();
  const label = TAXONOMY_LABELS[kind];
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(blank);
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);
  const [busy, setBusy] = useState(false);

  function open(row: TaxonomyRow | null) {
    setError(null);
    setDraft(
      row
        ? {
            name: row.name,
            slug: row.slug,
            slugTouched: true,
            tenantNote: row.tenantNote ?? "",
            isFeatured: row.isFeatured ?? false,
            parentId: row.parentId ?? "",
            tagKind: (row.tagKind as Draft["tagKind"]) ?? "style",
          }
        : blank,
    );
    setEditing(row ? row.id : "new");
  }

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const payload =
      kind === "brand"
        ? {
            name: draft.name,
            slug: draft.slug,
            tenantNote: draft.tenantNote,
            isFeatured: draft.isFeatured,
          }
        : kind === "kategori"
          ? { name: draft.name, slug: draft.slug, parentId: draft.parentId || null }
          : { name: draft.name, slug: draft.slug, kind: draft.tagKind };
    const res = await saveTaxonomy(kind, editing === "new" ? null : editing, payload).catch(
      () => null,
    );
    setBusy(false);
    if (!res) return setError({ message: "Belum bisa menghubungi server." });
    if (!res.ok) return setError({ field: res.field, message: res.error });
    toast("Tersimpan");
    setEditing(null);
    router.refresh();
  }

  async function remove(row: TaxonomyRow) {
    if (!window.confirm(`Hapus ${label.singular} "${row.name}"?`)) return;
    const res = await deleteTaxonomy(kind, row.id).catch(() => null);
    if (!res) return toast("Belum bisa menghubungi server.");
    if (!res.ok) return toast(res.error);
    toast("Terhapus");
    router.refresh();
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => open(null)}>Tambah {label.singular}</Button>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title={`Belum ada ${label.singular}.`}
          action={<Button onClick={() => open(null)}>Tambah {label.singular}</Button>}
        >
          {kind === "tag"
            ? "Tag membantu pembeli menemukan barang dengan gaya yang sama."
            : "Isi dulu sebelum menambah produk."}
        </EmptyState>
      ) : (
        <ul className="divide-line border-line divide-y border-y">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold">{r.name}</p>
                <p className="text-muted truncate text-[12px]">
                  {r.slug}
                  {r.extra
                    ? ` · ${kind === "tag" ? (TAG_KIND_LABELS[r.extra as keyof typeof TAG_KIND_LABELS] ?? r.extra) : r.extra}`
                    : ""}
                </p>
              </div>
              <span className="text-muted shrink-0 text-[12px]">{r.usage} produk</span>
              <Button variant="outline" size="sm" onClick={() => open(r)}>
                Ubah
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={r.usage > 0}
                title={r.usage > 0 ? `Dipakai oleh ${r.usage} produk` : undefined}
                onClick={() => remove(r)}
              >
                Hapus
              </Button>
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
          <TextField
            label="Nama"
            value={draft.name}
            maxLength={80}
            required
            error={error?.field === "name" ? error.message : undefined}
            onChange={(e) => {
              set("name", e.target.value);
              if (!draft.slugTouched) set("slug", slugify(e.target.value));
            }}
          />
          <TextField
            label="Slug"
            value={draft.slug}
            required
            hint="Dipakai di alamat halaman. Mengubahnya memutus tautan lama."
            error={error?.field === "slug" ? error.message : undefined}
            onChange={(e) => setDraft((d) => ({ ...d, slug: e.target.value, slugTouched: true }))}
          />
          {kind === "brand" ? (
            <>
              <TextField
                label="Catatan toko"
                value={draft.tenantNote}
                maxLength={200}
                hint="Mis. lokasi tenant di outlet."
                error={error?.field === "tenantNote" ? error.message : undefined}
                onChange={(e) => set("tenantNote", e.target.value)}
              />
              <Checkbox
                label="Tampilkan sebagai sorotan"
                checked={draft.isFeatured}
                onChange={(e) => set("isFeatured", e.target.checked)}
              />
            </>
          ) : null}
          {kind === "kategori" ? (
            <SelectField
              label="Induk"
              value={draft.parentId}
              onChange={(e) => set("parentId", e.target.value)}
            >
              <option value="">Tanpa induk</option>
              {parents
                .filter((p) => p.id !== editing)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </SelectField>
          ) : null}
          {kind === "tag" ? (
            <SelectField
              label="Jenis"
              value={draft.tagKind}
              onChange={(e) => set("tagKind", e.target.value as Draft["tagKind"])}
            >
              {TAG_KINDS.map((k) => (
                <option key={k} value={k}>
                  {TAG_KIND_LABELS[k]}
                </option>
              ))}
            </SelectField>
          ) : null}
          {error && !error.field ? (
            <p role="alert" className="text-rasp text-[13px] font-semibold">
              {error.message}
            </p>
          ) : null}
          <Button type="submit" size="lg" loading={busy} loadingLabel="Menyimpan…">
            Simpan
          </Button>
        </form>
      </Sheet>
    </>
  );
}
