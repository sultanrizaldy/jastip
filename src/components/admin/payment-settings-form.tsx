"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { savePaymentSettings } from "@/lib/actions/admin-f3";
import type { PaymentInstructions } from "@/lib/queries/orders";

type Bank = { bank: string; number: string; holder: string };
const blankBank: Bank = { bank: "", number: "", holder: "" };

/** Rekening dan batas waktu bayar. Pembeli melihat ini hanya setelah stok dikonfirmasi. Tanpa payment gateway. */
export function PaymentSettingsForm({ initial }: { initial: PaymentInstructions }) {
  const router = useRouter();
  const [banks, setBanks] = useState<Bank[]>(initial.banks.length ? initial.banks : [blankBank]);
  const [hours, setHours] = useState(String(initial.deadlineHours));
  const [note, setNote] = useState(initial.note ?? "");
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const err = (f: string) => (error?.field === f ? error.message : undefined);
  const setBank = (i: number, k: keyof Bank, v: string) =>
    setBanks((b) => b.map((x, n) => (n === i ? { ...x, [k]: v } : x)));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await savePaymentSettings({
      banks: banks.filter((b) => b.bank || b.number || b.holder),
      deadlineHours: Number(hours),
      note: note || null,
    }).catch(() => null);
    setBusy(false);
    if (!res) return setError({ message: "Belum bisa menghubungi server." });
    if (!res.ok) return setError({ field: res.field, message: res.error });
    toast("Pengaturan pembayaran tersimpan");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="grid max-w-[720px] gap-8">
      {error && !error.field ? (
        <p role="alert" className="text-rasp text-[14px]">
          {error.message}
        </p>
      ) : null}
      <fieldset className="grid gap-5">
        <legend className="font-display mb-2 text-[28px] leading-none font-semibold">
          Rekening
        </legend>
        {banks.map((b, i) => (
          <div key={i} className="border-line grid gap-3 rounded-lg border bg-white p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                label={`Bank ${i + 1}`}
                value={b.bank}
                onChange={(e) => setBank(i, "bank", e.target.value)}
                error={err(`banks.${i}.bank`)}
                maxLength={40}
              />
              <TextField
                label="Nomor rekening"
                inputMode="numeric"
                value={b.number}
                onChange={(e) => setBank(i, "number", e.target.value)}
                error={err(`banks.${i}.number`)}
                maxLength={40}
              />
            </div>
            <TextField
              label="Nama pemilik rekening"
              value={b.holder}
              onChange={(e) => setBank(i, "holder", e.target.value)}
              error={err(`banks.${i}.holder`)}
              maxLength={80}
            />
            {banks.length > 1 ? (
              <div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setBanks((all) => all.filter((_, n) => n !== i))}
                >
                  Hapus rekening {i + 1}
                </Button>
              </div>
            ) : null}
          </div>
        ))}
        {banks.length < 4 ? (
          <div>
            <Button variant="outline" onClick={() => setBanks((all) => [...all, blankBank])}>
              Tambah rekening
            </Button>
          </div>
        ) : null}
        {err("banks") ? (
          <p role="alert" className="text-rasp text-[13px]">
            {err("banks")}
          </p>
        ) : null}
      </fieldset>

      <fieldset className="grid gap-4">
        <legend className="font-display mb-2 text-[28px] leading-none font-semibold">
          Batas bayar
        </legend>
        <TextField
          label="Batas waktu bayar (jam)"
          inputMode="numeric"
          value={hours}
          onChange={(e) => setHours(e.target.value.replace(/\D/g, ""))}
          error={err("deadlineHours")}
          hint="Dihitung dari saat status pesanan menjadi Menunggu bayar. Sistem tidak membatalkan otomatis."
        />
        <TextField
          label="Catatan untuk pembeli (opsional)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          error={err("note")}
          maxLength={280}
          hint="Tampil di halaman status, mis. 'Transfer sesuai nominal sampai digit terakhir.'"
        />
      </fieldset>

      <p className="text-muted text-[13px]">
        Pembayaran dikelola langsung olehmu. Website hanya menampilkan instruksi, menerima bukti,
        dan mencatat status. Gambar QRIS menyusul.
      </p>
      <div>
        <Button type="submit" loading={busy} loadingLabel="Menyimpan…">
          Simpan pengaturan pembayaran
        </Button>
      </div>
    </form>
  );
}
