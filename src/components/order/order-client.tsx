"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/sheet";
import { IconCheck, IconCopy, IconPrint, IconUpload } from "@/components/ui/icons";
import { cancelOrderByBuyer, uploadPaymentProof } from "@/lib/actions/orders";

export function CopyButton({ text, label = "Salin" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button
      variant="outline"
      size="sm"
      icon={done ? <IconCheck size={16} /> : <IconCopy size={16} />}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 2000);
        } catch {
          /* disalin manual dari layar */
        }
      }}
    >
      {done ? "Tersalin" : label}
    </Button>
  );
}

export function PrintButton() {
  return (
    <Button
      variant="outline"
      fullWidth
      icon={<IconPrint size={18} />}
      onClick={() => window.print()}
    >
      Cetak ringkasan
    </Button>
  );
}

/** Unggah bukti transfer: satu foto, JPG/PNG/WebP, maksimal 5 MB. Galat tampil di bawah kotak. */
export function ProofUpload({
  token,
  variant = "empty",
}: {
  token: string;
  variant?: "empty" | "retry";
}) {
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onPick(file: File | undefined) {
    if (!file) return;
    setError(null);
    const fd = new FormData();
    fd.set("token", token);
    fd.set("proof", file);
    start(async () => {
      const res = await uploadPaymentProof(fd).catch(() => null);
      if (!res) return setError("Belum bisa mengunggah. Periksa koneksi lalu coba lagi.");
      if (!res.ok) return setError(res.error);
      router.refresh();
    });
  }

  return (
    <div className="border-ink mt-3 rounded-[20px] border-[1.5px] border-dashed bg-white p-4.5 text-center">
      <span className="flex justify-center">
        <IconUpload size={26} />
      </span>
      <p className="mt-1.5 text-[14px] font-bold">
        {variant === "retry" ? "Upload ulang bukti" : "Upload bukti transfer"}
      </p>
      <p className="text-muted mt-0.5 text-[12px]">JPG, PNG atau WebP · maksimal 5 MB</p>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-label="Pilih foto bukti transfer"
        onChange={(e) => {
          onPick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <Button
        className="mt-3"
        fullWidth
        loading={pending}
        loadingLabel="Mengunggah…"
        icon={<IconUpload size={18} />}
        onClick={() => input.current?.click()}
      >
        Pilih foto
      </Button>
      {error ? (
        <p role="alert" className="text-rasp mt-2 text-[12px] font-semibold">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function CancelOrder({ token }: { token: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={pending}
        className="min-h-11 text-[14px] font-semibold underline underline-offset-4 disabled:opacity-50"
      >
        Batalkan pesanan
      </button>
      {error ? (
        <p role="alert" className="text-rasp text-[12px] font-semibold">
          {error}
        </p>
      ) : null}
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Batalkan pesanan?"
        description="Pesanan ini ditandai dibatalkan dan tidak diproses. Belum ada pembayaran yang perlu dikembalikan."
        cancelLabel="Kembali"
        confirmLabel="Batalkan"
        onConfirm={() =>
          start(async () => {
            setError(null);
            const res = await cancelOrderByBuyer(token).catch(() => null);
            if (!res) return setError("Belum bisa membatalkan. Coba lagi sebentar.");
            if (!res.ok) return setError(res.error);
            router.refresh();
          })
        }
      />
    </>
  );
}
