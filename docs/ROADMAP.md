# Roadmap

> Sumber utama: [PRD.md](./PRD.md) bagian 6 (pemetaan fitur) dan bagian 7 (fase). Tabel ini hanya ringkasan urutan kerja.
> Ukuran adalah perbandingan relatif (S < M < L < XL), bukan janji tanggal.

| Fase | Ukuran | Isi | Kriteria selesai |
|---|---|---|---|
| **F0 Fondasi** | S | Scaffold Next.js, TypeScript strict, Tailwind v4 + token dari DESIGN.md, lint, CI, proyek Supabase, migrasi awal, deploy preview. File lama ke `legacy/` | `main` otomatis terdeploy, CI hijau |
| **F1 Katalog dan Titipan** | L | Skema + RLS, impor Sheet, beranda, katalog + filter + pencarian dasar, halaman produk, Titipan ke WhatsApp, favorit lokal, SEO, admin dasar (login, CRUD, uploader, aksi massal), cutover | Lighthouse mobile ≥ 90, filter bisa dibagikan, admin tambah produk dari HP < 2 menit, alur ≤ 3 tap teruji, domain utama menuju v2. **Rilis pertama, menggantikan v1** |
| **F2 Marketing dan pertumbuhan** | M–L | Modul marketing + editor, `/bio`, kartu share, link UTM, search overlay, brand dan koleksi, status stok, penanda ring, dashboard ringkas | Admin membuat kampanye lengkap tanpa developer, klik WhatsApp per kanal terlihat |
| **F3 Semi-commerce** | XL | Pesanan tercatat, nomor order, halaman status, batch dan pre-order, pembayaran manual, inbox pesanan, audit log, notifikasi WhatsApp templat, privasi | Pembeli melihat status tanpa bertanya, admin memproses dari inbox, tidak ada pesanan hilang |
| **F4 Commerce penuh** | XL | Akun pelanggan, payment gateway, ongkir dan resi, WhatsApp otomatis, voucher, ulasan terverifikasi, peran multi-admin, laporan | Pesanan berjalan tanpa pesan manual, kecuali konfirmasi stok |
| **F5 Skala** | terbuka | Segmentasi, loyalitas, broadcast, blog, rekomendasi, PWA, multi-penjual | Berdasarkan data F2–F4 |

## Aturan kerja

- Satu fase, satu hasil yang bisa dirilis dan diukur. Fase berikutnya dimulai setelah kriteria selesai fase sebelumnya terpenuhi.
- Layar yang belum didesain (kolom "Desain" di PRD bagian 6) dirancang di canvas dan disetujui pemilik sebelum dibangun.
- Skema database berubah hanya lewat migrasi dan pembaruan `DATA_MODEL.md`.
- Urutan F2 dan F3 bisa ditukar bila pesanan tercatat lebih mendesak daripada marketing.
- v2 = F0–F3. F4 dianggap v3 dan memerlukan pembaruan `CLAUDE.md` (lihat PRD bagian 11).
