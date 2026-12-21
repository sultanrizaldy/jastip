import type { Metadata } from "next";
import { SavedList } from "@/components/catalog/saved-list";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { getPublicSettings } from "@/lib/queries/settings";

export const metadata: Metadata = {
  title: "Tersimpan",
  description: "Barang yang kamu simpan di perangkat ini.",
  robots: { index: false, follow: false },
  alternates: { canonical: "/tersimpan" },
};

export default async function SavedPage() {
  const settings = await getPublicSettings();
  return (
    <div className="mx-auto max-w-[1440px] px-[var(--gutter)] py-8 md:py-12">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Tersimpan" }]} />
      <h1 className="font-display mt-4 text-[44px] leading-none font-semibold md:text-[72px]">
        Tersimpan
      </h1>
      <p className="text-muted mt-3 max-w-[520px] text-[14px] leading-relaxed">
        Daftar ini hanya ada di perangkat ini. Tidak ada akun, jadi tidak ikut pindah ke HP lain.
      </p>
      <div className="mt-8">
        <SavedList waNumber={settings.whatsapp.number} />
      </div>
    </div>
  );
}
