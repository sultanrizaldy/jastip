"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import { TextField } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { saveSettings } from "@/lib/actions/content";
import type { AdminSettings } from "@/lib/admin/content";

/** Pengaturan toko, WhatsApp, dan sosial (S5.1). Handle sosial berlabel "contoh" sampai pemilik mengisi yang asli. */
export function SettingsForm({ initial }: { initial: AdminSettings }) {
  const router = useRouter();
  const [v, setV] = useState<AdminSettings>(initial);
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof AdminSettings>(k: K, x: AdminSettings[K]) =>
    setV((d) => ({ ...d, [k]: x }));
  const err = (f: keyof AdminSettings) => (error?.field === f ? error.message : undefined);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await saveSettings(v).catch(() => null);
    setBusy(false);
    if (!res) return setError({ message: "Belum bisa menghubungi server." });
    if (!res.ok) return setError({ field: res.field, message: res.error });
    toast("Tersimpan");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="grid max-w-[720px] gap-8">
      <fieldset className="grid gap-4">
        <legend className="font-display mb-2 text-[28px] leading-none font-semibold">Toko</legend>
        <TextField
          label="Nama toko"
          value={v.storeName}
          maxLength={60}
          required
          error={err("storeName")}
          onChange={(e) => set("storeName", e.target.value)}
        />
        <TextField
          label="Alamat"
          value={v.address}
          maxLength={200}
          error={err("address")}
          onChange={(e) => set("address", e.target.value)}
        />
        <TextField
          label="Tautan peta"
          value={v.mapsUrl}
          hint="Diawali https://"
          error={err("mapsUrl")}
          onChange={(e) => set("mapsUrl", e.target.value)}
        />
        <TextField
          label="Jam balas"
          value={v.hours}
          maxLength={80}
          hint="Ditampilkan di footer dan halaman kontak."
          error={err("hours")}
          onChange={(e) => set("hours", e.target.value)}
        />
      </fieldset>

      <fieldset className="grid gap-4">
        <legend className="font-display mb-2 text-[28px] leading-none font-semibold">
          WhatsApp
        </legend>
        <TextField
          label="Nomor WhatsApp"
          value={v.whatsappNumber}
          inputMode="numeric"
          required
          hint="Diawali 62, tanpa + atau spasi."
          error={err("whatsappNumber")}
          onChange={(e) => set("whatsappNumber", e.target.value)}
        />
        <TextField
          label="Tautan channel"
          value={v.channelUrl}
          hint="Opsional. Untuk tombol Join channel."
          error={err("channelUrl")}
          onChange={(e) => set("channelUrl", e.target.value)}
        />
        <TextField
          label="Sapaan pembuka pesan"
          value={v.greeting}
          maxLength={160}
          required
          error={err("greeting")}
          onChange={(e) => set("greeting", e.target.value)}
        />
      </fieldset>

      <fieldset className="grid gap-4">
        <legend className="font-display mb-2 text-[28px] leading-none font-semibold">Sosial</legend>
        <TextField
          label="Instagram"
          value={v.instagram}
          hint="Tanpa @."
          error={err("instagram")}
          onChange={(e) => set("instagram", e.target.value)}
        />
        <TextField
          label="TikTok"
          value={v.tiktok}
          hint="Tanpa @."
          error={err("tiktok")}
          onChange={(e) => set("tiktok", e.target.value)}
        />
        <Checkbox
          label="Handle ini masih contoh (tampil berlabel contoh)"
          checked={v.isPlaceholder}
          onChange={(e) => set("isPlaceholder", e.target.checked)}
        />
        {v.isPlaceholder ? (
          <p className="bg-butter rounded-[14px] p-4 text-[13px] leading-relaxed">
            Selama dicentang, situs menandai handle sebagai contoh. Hapus centang setelah kamu
            mengisi akun Instagram dan TikTok yang asli.
          </p>
        ) : null}
      </fieldset>

      {error && !error.field ? (
        <p role="alert" className="text-rasp text-[13px] font-semibold">
          {error.message}
        </p>
      ) : null}
      <div>
        <Button type="submit" disabled={busy}>
          {busy ? "Menyimpan…" : "Simpan pengaturan"}
        </Button>
      </div>
    </form>
  );
}
