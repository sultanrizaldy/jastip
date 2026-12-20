/** Navigasi admin (ADMIN 4). Item fase berikutnya disembunyikan, bukan ditampilkan kosong. */
export interface AdminNavItem {
  label: string;
  href: string;
  children?: { label: string; href: string }[];
}

export const ADMIN_NAV: AdminNavItem[] = [
  { label: "Dashboard", href: "/admin" },
  {
    label: "Produk",
    href: "/admin/produk",
    children: [
      { label: "Semua produk", href: "/admin/produk" },
      { label: "Tambah cepat", href: "/admin/produk/baru" },
      { label: "Impor dan ekspor", href: "/admin/produk/impor" },
    ],
  },
];

/** Lima tab bawah di mobile. Tab fase berikutnya muncul bersama fiturnya. */
export const ADMIN_TABS = [
  { label: "Dashboard", href: "/admin" },
  { label: "Produk", href: "/admin/produk" },
];
