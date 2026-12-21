import type { Faq, StaticPage } from "../queries/pages";

/**
 * FAQ dan halaman statis contoh untuk mode fixtures. Semua isi adalah contoh bentuk data dan
 * penanda [dalam kurung siku]; teks hukum (privasi, syarat) sengaja tidak ditulis di sini.
 */
export const fixtureFaqs: Faq[] = [
  {
    id: "fx-faq-1",
    group: "order",
    question: "Bagaimana cara memesan?",
    answer:
      "Pilih barang, tambahkan ke Titipan, lalu kirim lewat WhatsApp. Admin mengecek stok di toko dan membalas di sana.",
    sortOrder: 1,
  },
  {
    id: "fx-faq-2",
    group: "order",
    question: "Perlu bikin akun?",
    answer: "Tidak. Kirim Titipan lewat WhatsApp, admin membalas di sana.",
    sortOrder: 2,
  },
  {
    id: "fx-faq-3",
    group: "payment",
    question: "Kapan aku bayar?",
    answer:
      "Setelah admin mengonfirmasi stok di toko. Tidak ada pembayaran di muka. Cara bayar: [contoh: transfer atau QRIS].",
    sortOrder: 1,
  },
  {
    id: "fx-faq-4",
    group: "payment",
    question: "Kenapa total akhir bisa beda?",
    answer:
      "Harga di toko bisa berubah. Total di Titipan adalah estimasi; angka final dikonfirmasi admin.",
    sortOrder: 2,
  },
  {
    id: "fx-faq-5",
    group: "shipping",
    question: "Barangnya dikirim atau diambil?",
    answer: "[Contoh: opsi pengiriman dan pengambilan diisi pemilik di admin.]",
    sortOrder: 1,
  },
  {
    id: "fx-faq-6",
    group: "general",
    question: "Bagaimana kalau barangnya habis?",
    answer:
      "Admin akan memberi kabar dan menawarkan warna atau ukuran lain. Kamu bebas membatalkan.",
    sortOrder: 1,
  },
];

const iso = "2026-12-01T00:00:00Z";

export const fixturePages: StaticPage[] = [
  {
    slug: "cara-kerja",
    title: "Cara kerja",
    bodyMd: [
      "> Pilih barang, kirim Titipan, kami cek stok di toko. Bayar setelah stok pasti.",
      "## Pilih dan kirim Titipan",
      "Tambahkan barang ke Titipan dari katalog. Kamu tidak perlu akun.",
      "- Pilih barang dan ukuran (atau tanya admin soal ukuran).",
      "- Kirim Titipan lewat WhatsApp.",
      "## Admin cek stok di toko",
      "Admin mengecek ketersediaan langsung di Jakarta Premium Outlet, lalu mengabari kamu.",
      "## Bayar setelah stok pasti",
      "Pembayaran dilakukan setelah stok dikonfirmasi. Cara bayar: [contoh: transfer atau QRIS].",
    ].join("\n\n"),
    seoTitle: null,
    seoDescription: null,
    updatedAt: iso,
  },
  {
    slug: "tentang",
    title: "Tentang kami",
    bodyMd: [
      "## Jastip Premium",
      "Jasa titip untuk barang dari Jakarta Premium Outlet, Alam Sutera. [Cerita singkat toko diisi pemilik.]",
    ].join("\n\n"),
    seoTitle: null,
    seoDescription: null,
    updatedAt: iso,
  },
];
