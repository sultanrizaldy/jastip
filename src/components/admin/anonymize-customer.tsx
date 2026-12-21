"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { anonymizeCustomer } from "@/lib/actions/admin-f3";

export function AnonymizeCustomer({ id, disabled }: { id: string; disabled: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <Button variant="outline" disabled={disabled || busy} onClick={() => setOpen(true)}>
        Anonimkan
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Anonimkan pelanggan ini?"
        description="Nama, nomor, catatan, dan alamat diganti penanda, dan bukti bayar dihapus. Pesanan dan angka tetap ada untuk pembukuan. Tidak bisa dibatalkan."
        confirmLabel="Ya, anonimkan"
        cancelLabel="Batal"
        onConfirm={async () => {
          setBusy(true);
          const res = await anonymizeCustomer(id).catch(() => null);
          setBusy(false);
          if (!res) return toast("Belum bisa menghubungi server.");
          if (!res.ok) return toast(res.error);
          toast("Pelanggan dianonimkan");
          router.refresh();
        }}
      />
    </>
  );
}
