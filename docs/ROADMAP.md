# Roadmap

| Fase | Isi | Kriteria selesai |
|---|---|---|
| 0. Fondasi | Repo Next.js, TypeScript, Tailwind, lint, CI, proyek Supabase, migrasi awal, deploy preview Vercel | `main` otomatis terdeploy, CI hijau |
| 1. Design system | Token, tipografi, komponen dasar, halaman contoh | Storybook-lite di `/dev/ui` atau halaman kitchen sink disetujui |
| 2. Data dan impor | Skema, RLS, seed, script impor Sheet | Katalog lama tampil lengkap di DB, laporan foto gagal < 2% |
| 3. Katalog publik | Beranda, katalog + filter + search, halaman produk, SEO | Lighthouse mobile ≥ 90, filter terbagikan lewat URL |
| 4. Order WA dan wishlist | Pesan WA otomatis, wishlist, kirim wishlist | Alur 3 tap teruji di e2e |
| 5. Admin | Auth, CRUD, uploader, aksi massal, revalidasi | Admin menambah produk dari HP < 2 menit |
| 6. Hardening dan cutover | Uji beban ringan, a11y audit, redirect domain, arsip v1 | Domain utama menuju v2 |
| 7. V1.1 | Restock, testimoni, dashboard klik | Sesuai prioritas |

Urutan fase 2 dan 5 bisa dibalik bila Anda ingin mulai mengisi produk lewat admin lebih dulu.
