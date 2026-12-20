/** Navigasi utama (DESIGN 4.6). Label komersial boleh Inggris (DESIGN 7). */
export interface NavItem {
  label: string;
  href: string;
  accent?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { label: "New In", href: "/katalog?sort=new" },
  { label: "Sale", href: "/katalog?sort=save", accent: true },
  { label: "Sneakers", href: "/katalog?category=sneakers" },
  { label: "Slippers", href: "/katalog?category=slippers" },
  { label: "Bags", href: "/katalog?category=bags" },
  { label: "Brands", href: "/katalog#brand" },
];

export const HELP_ITEMS: NavItem[] = [
  { label: "How it works", href: "/#cara-kerja" },
  { label: "FAQ", href: "/#faq" },
  { label: "Hubungi admin", href: "/#kontak" },
];
