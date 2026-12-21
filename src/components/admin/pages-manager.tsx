"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import { TextArea, TextField } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { deletePage, savePage } from "@/lib/actions/content";
import type { AdminPage } from "@/lib/admin/content";
import { slugify } from "@/lib/admin/slug";
import { isLegalSlug } from "@/lib/schemas/content";

interface Draft {
  slug: string;
  slugTouched: boolean;
  title: string;
  bodyMd: string;
  isPublished: boolean;
  seoTitle: string;
  seoDescription: string;
  legalReviewed: boolean;
}
const blank: Draft = {
  slug: "",
  slugTouched: false,
  title: "",
  bodyMd: "",
  isPublished: false,
  seoTitle: "",
  seoDescription: "",
  legalReviewed: false,
};

/**
 * Halaman statis (S5.3). Privasi dan syarat terkunci: tidak bisa tayang sebelum owner mencentang
 * "Sudah ditinjau". Teks hukum ditulis pemilik bersama penasihat hukum, bukan oleh sistem.
 */
export function PagesManager({ rows, isOwner }: { rows: AdminPage[]; isOwner: boolean }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(blank);
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const err = (f: keyof Draft) => (error?.field === f ? error.message : undefined);
  const legal = isLegalSlug(draft.slug);

  function open(row: AdminPage | null) {
    setError(null);
    setDraft(
      row
        ? {
            slug: row.slug,
            slugTouched: true,
            title: row.title,
            bodyMd: row.bodyMd,
            isPublished: row.isPublished,
            seoTitle: row.seoTitle,
            seoDescription: row.seoDescription,
            legalReviewed: false,
          }
        : blank,
    );
    setEditing(row ? row.id : "new");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await savePage(editing === "new" ? null : editing, draft).catch(() => null);
    setBusy(false);
    if (!res) return setError({ message: "Belum bisa menghubungi server." });
    if (!res.ok) return setError({ field: res.field, message: res.error });
    toast("Tersimpan");
    setEditing(null);
    router.refresh();
  }

  async function remove(r: AdminPage) {
    if (!window.confirm(`Hapus halaman "${r.title}"?`)) return;
    const res = await deletePage(r.id).catch(() => null);
    if (!res) return toast("Belum bisa menghubungi server.");
    if (!res.ok) return toast(res.error);
    toast("Terhapus");
    router.refresh();
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => open(null)}>Tambah halaman</Button>
      </div>
      {rows.length === 0 ? (
        <EmptyState
          title="Belum ada"
          accent="halaman"
          action={<Button onClick={() => open(null)}>Tambah halaman</Button>}
        >
          Halaman seperti cara kerja, tentang, dan kontak.
        </EmptyState>
      ) : (
        <ul className="divide-line border-line divide-y border-y">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1 basis-56">
                <p className="truncate text-[15px] font-semibold">{r.title}</p>
                <p className="text-muted text-[12px]">
                  /{r.slug}
                  {isLegalSlug(r.slug) ? " · halaman hukum, butuh tinjauan" : ""}
                </p>
              </div>
              <span
                className={`rounded-pill px-3 py-1 text-[11px] font-bold tracking-[0.1em] uppercase ${r.isPublished ? "bg-ink text-white" : "bg-bone text-ink"}`}
              >
                {r.isPublished ? "Tayang" : "Draf"}
              </span>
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
        title={editing === "new" ? "Tambah halaman" : "Ubah halaman"}
      >
        <form onSubmit={submit} className="flex flex-col gap-4 p-5">
          <TextField
            label="Judul"
            value={draft.title}
            maxLength={80}
            required
            error={err("title")}
            onChange={(e) => {
              set("title", e.target.value);
              if (!draft.slugTouched) set("slug", slugify(e.target.value));
            }}
          />
          <TextField
            label="Slug"
            value={draft.slug}
            required
            hint="Alamat halaman: /slug"
            error={err("slug")}
            onChange={(e) => setDraft((d) => ({ ...d, slug: e.target.value, slugTouched: true }))}
          />
          <TextArea
            label="Isi (Markdown ringan)"
            value={draft.bodyMd}
            rows={12}
            maxLength={20000}
            hint="## judul bagian, - daftar, > kotak Singkatnya, **tebal**, [tautan](/katalog)"
            error={err("bodyMd")}
            onChange={(e) => set("bodyMd", e.target.value)}
          />
          <TextField
            label="Judul SEO"
            value={draft.seoTitle}
            maxLength={70}
            error={err("seoTitle")}
            onChange={(e) => set("seoTitle", e.target.value)}
          />
          <TextField
            label="Deskripsi SEO"
            value={draft.seoDescription}
            maxLength={160}
            error={err("seoDescription")}
            onChange={(e) => set("seoDescription", e.target.value)}
          />
          {legal ? (
            <div className="bg-butter grid gap-3 rounded-[14px] p-4">
              <p className="text-[13px] leading-relaxed">
                Ini halaman hukum. Tayangkan hanya setelah teksnya ditinjau penasihat hukum.
                {isOwner ? "" : " Hanya owner yang bisa menayangkannya."}
              </p>
              <Checkbox
                label="Sudah ditinjau"
                disabled={!isOwner}
                checked={draft.legalReviewed}
                onChange={(e) => set("legalReviewed", e.target.checked)}
              />
              {err("legalReviewed") ? (
                <p className="text-rasp text-[12px] font-semibold">{err("legalReviewed")}</p>
              ) : null}
            </div>
          ) : null}
          <Checkbox
            label="Tayangkan"
            checked={draft.isPublished}
            onChange={(e) => set("isPublished", e.target.checked)}
          />
          {err("isPublished") ? (
            <p className="text-rasp text-[12px] font-semibold">{err("isPublished")}</p>
          ) : null}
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
