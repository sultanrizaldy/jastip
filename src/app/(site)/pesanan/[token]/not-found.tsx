import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { IconLock, IconWhatsApp } from "@/components/ui/icons";
import { getPublicSettings } from "@/lib/queries/settings";
import { buildWaUrl } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Pesanan tidak ditemukan",
  robots: { index: false, follow: false },
};

export default async function OrderNotFound() {
  const { whatsapp } = await getPublicSettings();
  return (
    <div className="mx-auto max-w-[520px] px-6 py-16 md:py-24">
      <span className="bg-bone grid size-16 place-items-center rounded-full">
        <IconLock size={28} />
      </span>
      <h1 className="font-display mt-4 text-[44px] leading-none font-semibold">
        Pesanan tidak <i className="text-rasp">ditemukan</i>
      </h1>
      <p className="text-muted mt-3 text-[14px] leading-relaxed">
        Tautan ini salah, kedaluwarsa, atau pesanannya sudah dihapus. Cek lagi tautan dari WhatsApp,
        atau tanya admin dengan nomor order.
      </p>
      <div className="mt-6 grid gap-2.5">
        <ButtonLink
          href={buildWaUrl(whatsapp.number, "Halo, aku mau tanya soal pesananku.")}
          external
          fullWidth
          icon={<IconWhatsApp size={18} />}
        >
          Tanya admin
        </ButtonLink>
        <ButtonLink href="/" variant="outline" fullWidth>
          Ke beranda
        </ButtonLink>
      </div>
    </div>
  );
}
