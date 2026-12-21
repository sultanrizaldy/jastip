"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { EmptyState } from "@/components/states/empty-state";
import { Button, buttonClasses } from "@/components/ui/button";
import { SelectField, TextField } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { createUtmLink, deleteUtmLink } from "@/lib/actions/utm-links";
import type { AdminUtmLink } from "@/lib/admin/utm-links";
import { MEDIUMS, SOURCES } from "@/lib/schemas/utm-link";

interface Draft {
  name: string;
  shortCode: string;
  destinationPath: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmContent: string;
}
const blank: Draft = {
  name: "",
  shortCode: "",
  destinationPath: "/katalog",
  utmSource: "instagram",
  utmMedium: "story",
  utmCampaign: "",
  utmContent: "",
};

/** Pembuat tautan kampanye (A8): `/go/{kode}`, salin, QR, dan klik 7 dan 30 hari. */
export function UtmLinksManager({
  rows,
  destinations,
}: {
  rows: AdminUtmLink[];
  destinations: { value: string; label: string }[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(blank);
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const err = (f: keyof Draft) => (error?.field === f ? error.message : undefined);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await createUtmLink(draft).catch(() => null);
    setBusy(false);
    if (!res) return setError({ message: "Belum bisa menghubungi server." });
    if (!res.ok) return setError({ field: res.field, message: res.error });
    toast("Tautan dibuat");
    setOpen(false);
    router.refresh();
  }

  async function copy(code: string) {
    const url = `${window.location.origin}/go/${code}`;
    try {
      await navigator.clipboard.writeText(url);
      toast("Tautan disalin");
    } catch {
      toast(url);
    }
  }

  async function remove(r: AdminUtmLink) {
    if (
      !window.confirm(
        `Hapus tautan "${r.name}"? Tautan yang sudah dibagikan akan mengarah ke beranda.`,
      )
    )
      return;
    const res = await deleteUtmLink(r.id).catch(() => null);
    if (!res) return toast("Belum bisa menghubungi server.");
    if (!res.ok) return toast(res.error);
    toast("Terhapus");
    router.refresh();
  }

  const newButton = (
    <Button
      onClick={() => {
        setDraft(blank);
        setError(null);
        setOpen(true);
      }}
    >
      Buat tautan
    </Button>
  );

  return (
    <>
      <div className="mb-4 flex justify-end">{newButton}</div>
      {rows.length === 0 ? (
        <EmptyState title="Belum ada" accent="tautan" action={newButton}>
          Tautan kampanye mengukur dari mana pembeli datang: story, bio, atau broadcast.
        </EmptyState>
      ) : (
        <ul className="divide-line border-line divide-y border-y">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1 basis-60">
                <p className="truncate text-[15px] font-semibold">{r.name}</p>
                <p className="text-muted text-[12px]">
                  /go/{r.shortCode} → {r.destinationPath}
                </p>
                <p className="text-muted text-[12px]">
                  {r.utmSource} · {r.utmMedium} · {r.utmCampaign}
                  {r.utmContent ? ` · ${r.utmContent}` : ""}
                </p>
              </div>
              <p className="text-[13px] tabular-nums">
                <span className="font-semibold">{r.clicks7}</span> klik 7 hari ·{" "}
                <span className="font-semibold">{r.clicks30}</span> 30 hari
              </p>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => copy(r.shortCode)}>
                  Salin tautan
                </Button>
                <a
                  href={`/admin/qr/${r.shortCode}?format=png`}
                  download
                  className={buttonClasses({ variant: "outline", size: "sm" })}
                >
                  QR PNG
                </a>
                <a
                  href={`/admin/qr/${r.shortCode}?format=svg`}
                  download
                  className={buttonClasses({ variant: "outline", size: "sm" })}
                >
                  QR SVG
                </a>
                <Button variant="outline" size="sm" onClick={() => remove(r)}>
                  Hapus
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Sheet open={open} onOpenChange={setOpen} title="Buat tautan kampanye">
        <form onSubmit={submit} className="flex flex-col gap-4 p-5">
          <TextField
            label="Nama"
            value={draft.name}
            maxLength={60}
            required
            hint="Hanya terlihat di admin, mis. Story diskon Des."
            error={err("name")}
            onChange={(e) => set("name", e.target.value)}
          />
          <SelectField
            label="Tujuan"
            value={draft.destinationPath}
            error={err("destinationPath")}
            onChange={(e) => set("destinationPath", e.target.value)}
          >
            {destinations.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label} ({d.value})
              </option>
            ))}
          </SelectField>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label="Source"
              value={draft.utmSource}
              error={err("utmSource")}
              onChange={(e) => set("utmSource", e.target.value)}
            >
              {SOURCES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </SelectField>
            <SelectField
              label="Medium"
              value={draft.utmMedium}
              error={err("utmMedium")}
              onChange={(e) => set("utmMedium", e.target.value)}
            >
              {MEDIUMS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </SelectField>
          </div>
          <TextField
            label="Campaign"
            value={draft.utmCampaign}
            required
            hint="Huruf kecil, angka, tanda hubung. Mis. last-call-dec"
            error={err("utmCampaign")}
            onChange={(e) => set("utmCampaign", e.target.value)}
          />
          <TextField
            label="Content (opsional)"
            value={draft.utmContent}
            hint="Untuk membedakan variasi kreatif."
            error={err("utmContent")}
            onChange={(e) => set("utmContent", e.target.value)}
          />
          <TextField
            label="Kode pendek (opsional)"
            value={draft.shortCode}
            hint="Kosong = dibuat otomatis, 6 karakter."
            error={err("shortCode")}
            onChange={(e) => set("shortCode", e.target.value)}
          />
          {error && !error.field ? (
            <p role="alert" className="text-rasp text-[13px] font-semibold">
              {error.message}
            </p>
          ) : null}
          <div className="flex gap-3 pt-2">
            <Button type="submit" disabled={busy}>
              {busy ? "Membuat…" : "Buat tautan"}
            </Button>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Batal
            </Button>
          </div>
        </form>
      </Sheet>
    </>
  );
}
