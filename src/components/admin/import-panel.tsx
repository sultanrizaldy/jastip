"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { applyImport, dryRunImport, type ImportSummary } from "@/lib/actions/import";
import { CSV_COLUMNS } from "@/lib/admin/csv";

/** Impor CSV: unggah, uji (dry run), lalu terapkan. Tidak ada yang tersimpan sebelum konfirmasi. */
export function ImportPanel() {
  const [csv, setCsv] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState<"test" | "apply" | null>(null);

  async function onFile(file: File | undefined) {
    setSummary(null);
    setError(null);
    setDone(null);
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return setError("File terlalu besar (maks 2 MB).");
    setFileName(file.name);
    const text = await file.text();
    setCsv(text);
    setBusy("test");
    const res = await dryRunImport(text).catch(() => null);
    setBusy(null);
    if (!res) return setError("Belum bisa menghubungi server.");
    if (!res.ok) return setError(res.error);
    setSummary(res.data);
  }

  async function apply() {
    if (!csv) return;
    setBusy("apply");
    const res = await applyImport(csv).catch(() => null);
    setBusy(null);
    if (!res) return setError("Belum bisa menghubungi server.");
    if (!res.ok) return setError(res.error);
    setDone(
      `Selesai: ${res.data.created} dibuat, ${res.data.updated} diperbarui${res.data.failed ? `, ${res.data.failed} gagal` : ""}.`,
    );
    setSummary(null);
  }

  const template = `${CSV_COLUMNS.join(",")}\r\n,,Adidas,Sneakers,Campus 00s,Green,1700000,510000,100000,610000,1800000,,draft,,,37|38|39,,`;

  return (
    <div className="space-y-6">
      <section className="border-line rounded-lg border p-5 md:p-7">
        <h2 className="font-display text-[26px] font-semibold">
          <span className="text-rasp mr-3 text-[36px] italic">1</span>Templat
        </h2>
        <p className="text-ink-soft mt-3 text-[14px]">
          Unduh templat, isi di Excel atau Sheets, lalu unggah. Atau ekspor katalog yang ada, ubah,
          dan impor lagi.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <a
            className="rounded-pill border-ink inline-flex h-11 items-center border px-5 text-[13px] font-bold"
            download="templat-katalog.csv"
            href={`data:text/csv;charset=utf-8,${encodeURIComponent(template)}`}
          >
            Unduh templat CSV
          </a>
          {/* Unduhan berkas (route handler), bukan halaman: <a> biasa disengaja. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a
            className="rounded-pill border-line-strong inline-flex h-11 items-center border px-5 text-[13px] font-bold"
            href="/admin/produk/ekspor"
          >
            Ekspor katalog saat ini
          </a>
        </div>
        <p className="text-muted mt-3 text-[12px]">
          Pencocokan produk lewat <code>legacy_id</code> lalu <code>slug</code>. Pisahkan ukuran
          dengan tanda <code>|</code>.
        </p>
      </section>

      <section className="border-line rounded-lg border p-5 md:p-7">
        <h2 className="font-display text-[26px] font-semibold">
          <span className="text-rasp mr-3 text-[36px] italic">2</span>Unggah dan uji
        </h2>
        <label className="mt-4 block text-[14px] font-semibold" htmlFor="csv-file">
          File CSV
        </label>
        <input
          id="csv-file"
          type="file"
          accept=".csv,text/csv"
          onChange={(e) => void onFile(e.target.files?.[0])}
          className="mt-2 block min-h-11 w-full text-[14px]"
        />
        {busy === "test" ? (
          <p className="text-muted mt-3 text-[13px]" role="status">
            Memeriksa {fileName}…
          </p>
        ) : null}
        {error ? (
          <p
            role="alert"
            className="bg-rasp-tint text-rasp mt-4 rounded-md p-3 text-[13px] font-semibold"
          >
            {error}
          </p>
        ) : null}
        {done ? (
          <p role="status" className="bg-lav mt-4 rounded-md p-3 text-[14px] font-semibold">
            {done}
          </p>
        ) : null}

        {summary ? (
          <div className="mt-5 space-y-4">
            <p className="text-[15px]" role="status">
              Akan dibuat <b>{summary.creates}</b>, diubah <b>{summary.updates}</b>, error{" "}
              <b className={summary.errors.length ? "text-rasp" : ""}>{summary.errors.length}</b>.{" "}
              <span className="text-muted">Belum ada yang disimpan.</span>
            </p>
            {summary.skippedColumns.length ? (
              <p className="bg-butter rounded-md p-3 text-[13px]">
                Kolom ini belum diproses di versi ini dan diabaikan:{" "}
                {summary.skippedColumns.join(", ")}.
              </p>
            ) : null}
            {summary.errors.length ? (
              <ul
                className="bg-bone max-h-56 overflow-auto rounded-md p-4 text-[13px]"
                aria-label="Baris bermasalah"
              >
                {summary.errors.map((e) => (
                  <li key={`${e.line}-${e.message}`} className="py-1">
                    <b>Baris {e.line}:</b> {e.message}
                  </li>
                ))}
              </ul>
            ) : null}
            <Button
              onClick={() => void apply()}
              loading={busy === "apply"}
              loadingLabel="Menerapkan…"
              disabled={summary.creates + summary.updates === 0}
            >
              Terapkan {summary.creates + summary.updates} baris
            </Button>
          </div>
        ) : null}
      </section>
    </div>
  );
}
