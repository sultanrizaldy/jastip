"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import { SelectField, TextArea, TextField } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { deleteFaq, saveFaq } from "@/lib/actions/content";
import type { AdminFaq } from "@/lib/admin/content";
import { FAQ_GROUPS } from "@/lib/queries/pages";

interface Draft {
  question: string;
  answer: string;
  group: string;
  sortOrder: string;
  isActive: boolean;
}
const blank: Draft = { question: "", answer: "", group: "order", sortOrder: "0", isActive: true };

/** Editor FAQ (S5.2). Jawaban boleh memakai **tebal**, *miring*, dan [tautan](/katalog). */
export function FaqManager({ rows }: { rows: AdminFaq[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(blank);
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const err = (f: keyof Draft) => (error?.field === f ? error.message : undefined);

  function open(row: AdminFaq | null) {
    setError(null);
    setDraft(
      row
        ? {
            question: row.question,
            answer: row.answer,
            group: row.group,
            sortOrder: String(row.sortOrder),
            isActive: row.isActive,
          }
        : { ...blank, sortOrder: String(rows.length + 1) },
    );
    setEditing(row ? row.id : "new");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await saveFaq(editing === "new" ? null : editing, draft).catch(() => null);
    setBusy(false);
    if (!res) return setError({ message: "Belum bisa menghubungi server." });
    if (!res.ok) return setError({ field: res.field, message: res.error });
    toast("Tersimpan");
    setEditing(null);
    router.refresh();
  }

  async function remove(r: AdminFaq) {
    if (!window.confirm(`Hapus pertanyaan "${r.question}"?`)) return;
    const res = await deleteFaq(r.id).catch(() => null);
    if (!res) return toast("Belum bisa menghubungi server.");
    if (!res.ok) return toast(res.error);
    toast("Terhapus");
    router.refresh();
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => open(null)}>Tambah pertanyaan</Button>
      </div>
      {rows.length === 0 ? (
        <EmptyState
          title="Belum ada"
          accent="pertanyaan"
          action={<Button onClick={() => open(null)}>Tambah pertanyaan</Button>}
        >
          FAQ yang aktif tampil di /faq dan di beranda.
        </EmptyState>
      ) : (
        <ul className="divide-line border-line divide-y border-y">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1 basis-56">
                <p className="truncate text-[15px] font-semibold">{r.question}</p>
                <p className="text-muted text-[12px]">
                  {FAQ_GROUPS.find((g) => g.id === r.group)?.label} · urutan {r.sortOrder}
                  {r.isActive ? "" : " · disembunyikan"}
                </p>
              </div>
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
        title={editing === "new" ? "Tambah pertanyaan" : "Ubah pertanyaan"}
      >
        <form onSubmit={submit} className="flex flex-col gap-4 p-5">
          <TextField
            label="Pertanyaan"
            value={draft.question}
            maxLength={160}
            required
            error={err("question")}
            onChange={(e) => set("question", e.target.value)}
          />
          <TextArea
            label="Jawaban"
            value={draft.answer}
            maxLength={2000}
            rows={6}
            hint="**tebal**, *miring*, [tautan](/katalog)"
            error={err("answer")}
            onChange={(e) => set("answer", e.target.value)}
          />
          <SelectField
            label="Kelompok"
            value={draft.group}
            error={err("group")}
            onChange={(e) => set("group", e.target.value)}
          >
            {FAQ_GROUPS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Urutan"
            type="number"
            min={0}
            value={draft.sortOrder}
            hint="Angka kecil tampil lebih dulu."
            error={err("sortOrder")}
            onChange={(e) => set("sortOrder", e.target.value)}
          />
          <Checkbox
            label="Tampil di situs"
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
