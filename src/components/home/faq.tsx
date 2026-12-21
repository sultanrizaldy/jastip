import { Accordion } from "@/components/ui/accordion";
import { IconWhatsApp } from "@/components/ui/icons";

const FALLBACK = [
  {
    id: "bayar",
    title: "Kapan aku bayar?",
    content: "Setelah admin mengonfirmasi stok di toko. Tidak ada pembayaran di muka.",
  },
  {
    id: "habis",
    title: "Bagaimana kalau barangnya habis?",
    content:
      "Admin akan memberi kabar dan menawarkan warna atau ukuran lain. Kamu bebas membatalkan.",
  },
  {
    id: "harga",
    title: "Kenapa total akhir bisa beda?",
    content:
      "Harga di toko bisa berubah. Total di Titipan adalah estimasi; angka final dikonfirmasi admin.",
  },
  {
    id: "akun",
    title: "Perlu bikin akun?",
    content: "Tidak. Kirim Titipan lewat WhatsApp, admin membalas di sana.",
  },
];

export function Faq({
  channelUrl,
  items,
}: {
  channelUrl: string | null;
  /** Dari admin (maksimal empat). Kosong berarti pakai teks bawaan. */
  items?: { id: string; title: string; content: string }[];
}) {
  const list = items && items.length > 0 ? items : FALLBACK;
  return (
    <div className="grid gap-10 md:grid-cols-[1.4fr_1fr] md:gap-16">
      <Accordion items={list} defaultOpen={list[0] ? [list[0].id] : []} multiple={false} />
      <div className="bg-bone rounded-lg p-7 md:p-9">
        <h3 className="font-display text-[34px] leading-none font-semibold">
          Drop <i className="text-rasp">alerts</i>
        </h3>
        <p className="text-ink-soft mt-3 text-[14px]">
          Gabung channel WhatsApp untuk tahu barang baru lebih dulu.
        </p>
        {channelUrl ? (
          <a
            href={channelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-pill bg-ink hover:bg-ink-soft mt-6 inline-flex min-h-12 items-center gap-2 px-6 text-[13px] font-bold tracking-[0.1em] text-white uppercase"
          >
            <IconWhatsApp size={18} /> Join channel
          </a>
        ) : (
          <p className="text-muted mt-6 text-[13px]">Channel belum tersedia.</p>
        )}
      </div>
    </div>
  );
}
