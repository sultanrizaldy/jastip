/** Navigasi admin (ADMIN 4). Item fase berikutnya disembunyikan, bukan ditampilkan kosong. */
export interface AdminNavItem {
  label: string;
  href: string;
  children?: { label: string; href: string }[];
}

export const ADMIN_NAV: AdminNavItem[] = [
  { label: "Dashboard", href: "/admin" },
  {
    label: "Pesanan",
    href: "/admin/pesanan",
    children: [
      { label: "Inbox", href: "/admin/pesanan" },
      { label: "Batch", href: "/admin/pesanan/batch" },
      { label: "Kode promo", href: "/admin/pesanan/kode" },
      { label: "Pelanggan", href: "/admin/pelanggan" },
      { label: "Pembayaran", href: "/admin/pengaturan/pembayaran" },
    ],
  },
  {
    label: "Produk",
    href: "/admin/produk",
    children: [
      { label: "Semua produk", href: "/admin/produk" },
      { label: "Tambah cepat", href: "/admin/produk/baru" },
      { label: "Impor dan ekspor", href: "/admin/produk/impor" },
    ],
  },
  {
    label: "Marketing",
    href: "/admin/marketing/announcement",
    children: [
      { label: "Announcement", href: "/admin/marketing/announcement" },
      { label: "Hero", href: "/admin/marketing/hero" },
      { label: "Banner", href: "/admin/marketing/banner" },
      { label: "Highlight", href: "/admin/marketing/highlight" },
      { label: "Tombol /bio", href: "/admin/marketing/bio" },
    ],
  },
  { label: "Promosi", href: "/admin/promosi" },
  { label: "Koleksi", href: "/admin/koleksi" },
  { label: "Link kampanye", href: "/admin/link" },
  {
    label: "Konten",
    href: "/admin/konten/faq",
    children: [
      { label: "FAQ", href: "/admin/konten/faq" },
      { label: "Halaman statis", href: "/admin/konten/halaman" },
      { label: "Pengaturan toko", href: "/admin/pengaturan" },
    ],
  },
  {
    label: "Katalog",
    href: "/admin/katalog/brand",
    children: [
      { label: "Brand", href: "/admin/katalog/brand" },
      { label: "Kategori", href: "/admin/katalog/kategori" },
      { label: "Tag", href: "/admin/katalog/tag" },
    ],
  },
];

/** Lima tab bawah di mobile. Tab fase berikutnya muncul bersama fiturnya. */
export const ADMIN_TABS = [
  { label: "Dashboard", href: "/admin" },
  { label: "Pesanan", href: "/admin/pesanan" },
  { label: "Produk", href: "/admin/produk" },
];
