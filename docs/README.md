# Dokumentasi Jastip Premium v2

Jastip Premium adalah katalog jasa titip Jakarta Premium Outlet yang dibangun ulang sebagai **semi e-commerce profesional**: pembeli melihat produk dan memesan, pemilik mengelola katalog, marketing, promosi, dan pesanan dari `/admin`.

Prinsip utama: **pesanan dicatat sistem, dikonfirmasi manusia.** Pembayaran dikelola langsung oleh pemilik (transfer atau QRIS). **Tidak ada payment gateway, sekarang maupun nanti.**

## Urutan baca

| # | Dokumen | Isi | Baca bila |
|---|---|---|---|
| 1 | [PRD](./PRD.md) | Tujuan, persona, pemetaan fitur per domain, fase F0–F5, keputusan scope, pertanyaan terbuka | Mulai di sini |
| 2 | [ROADMAP](./ROADMAP.md) | Rincian epik per fase, ketergantungan, risiko | Merencanakan kerja |
| 3 | [DESIGN](./DESIGN.md) | Sistem desain yang **sudah disetujui**: token, komponen, halaman, gerak, salinan | Menyentuh UI apa pun |
| 4 | [ARCHITECTURE](./ARCHITECTURE.md) | Stack, rute, struktur folder, aliran data, cache, job | Menulis kode |
| 5 | [DATA_MODEL](./DATA_MODEL.md) | Tabel, enum, fungsi, trigger, RLS, storage, rencana migrasi | Menyentuh basis data |
| 6 | [ADMIN](./ADMIN.md) | Spesifikasi dashboard admin: peran, layar, alur, aksi massal | Membangun `/admin` |
| 7 | [ORDERS](./ORDERS.md) | Alur pesanan, status, pembayaran dikelola pemilik, pemenuhan, notifikasi | Membangun Titipan dan pesanan |
| 8 | [MARKETING](./MARKETING.md) | Modul marketing, promosi, badge, kampanye, `/bio`, kartu share | Membangun marketing |
| 9 | [MIGRATION](./MIGRATION.md) | Impor dari Google Sheet lama, pembersihan, cutover | Memindahkan data |
| 10 | [SECURITY](./SECURITY.md) | Model ancaman, auth, RLS, privasi, insiden | Setiap perubahan sensitif |
| 11 | [TESTING](./TESTING.md) | Strategi uji, alur e2e, aksesibilitas, performa, CI | Menulis atau meninjau uji |
| 12 | [DEPLOYMENT](./DEPLOYMENT.md) | Lingkungan, variabel, rilis, cron, pemantauan, pemulihan | Menyiapkan atau merilis |
| 13 | [ANALYTICS](./ANALYTICS.md) | Event, metrik, UTM, retensi | Mengukur |
| 14 | [SEO](./SEO.md) | URL, metadata, JSON-LD, sitemap, indeks | Halaman publik |
| 15 | [CONTENT_GUIDE](./CONTENT_GUIDE.md) | Foto, gaya bahasa, klaim yang boleh dan dilarang, daftar periksa | Mengisi konten |

Aturan kerja dan batasan keras untuk Claude Code dan kontributor ada di [`../CLAUDE.md`](../CLAUDE.md).

## Peta cepat per tugas

| Tugas | Dokumen |
|---|---|
| Membangun halaman publik | DESIGN → ARCHITECTURE → SEO → TESTING |
| Menambah tabel atau kolom | DATA_MODEL → SECURITY (RLS) → TESTING (uji RLS) |
| Membangun layar admin | ADMIN → DESIGN → DATA_MODEL |
| Membuat fitur marketing atau promosi | MARKETING → ADMIN → ANALYTICS → CONTENT_GUIDE |
| Membuat alur pesanan | ORDERS → DATA_MODEL → SECURITY |
| Mengimpor produk lama | MIGRATION → DATA_MODEL |
| Merilis | DEPLOYMENT → TESTING |

## Fase

| Fase | Intinya |
|---|---|
| **F0** Fondasi | Scaffold, token, CI, Supabase, deploy |
| **F1** Katalog dan Titipan | Katalog, produk, Titipan ke WhatsApp, admin dasar, impor, **menggantikan v1** |
| **F2** Marketing dan pertumbuhan | Hero, banner, announcement, `/bio`, UTM, promosi, kartu share |
| **F3** Semi-commerce | Pesanan tercatat, status, pembayaran dicatat, batch, inbox |
| **F4** Pelanggan dan operasional lanjutan | Akun, ulasan, ongkir, tim |
| **F5** Skala | Loyalitas, broadcast, blog, PWA |

**v2 = F0–F3.** Detail di [PRD](./PRD.md) bagian 7 dan [ROADMAP](./ROADMAP.md).

## Status dokumen

| Dokumen | Versi | Catatan |
|---|---|---|
| PRD | v0.3 | 10 pertanyaan terbuka di bagian 13 |
| ROADMAP | v0.3 | F4 dan F5 belum dirinci |
| DESIGN | disetujui (situs) | Search overlay, wishlist, dan landing kampanye **belum didesain**. Admin sudah dirancang (A0–A11) dan **menunggu persetujuan** |
| ARCHITECTURE | v0.2 | |
| DATA_MODEL | v0.2 | Keputusan terbuka di bagian 15 |
| ADMIN | v0.2 | Bagian 18 memuat rancangan visual yang diajukan |
| ORDERS, MARKETING, MIGRATION, SECURITY, TESTING, DEPLOYMENT, ANALYTICS, SEO, CONTENT_GUIDE | v0.1 | Draf lengkap, ditinjau pemilik sebelum eksekusi |

## Aturan memperbarui dokumen

1. Ubah perilaku, ubah dokumen di PR yang sama.
2. Skema berubah → migrasi **dan** `DATA_MODEL.md`.
3. Desain berubah → persetujuan pemilik dulu, lalu `DESIGN.md`.
4. Teks dokumen dalam Bahasa Indonesia ("kamu", santai). Istilah komersial (Titipan, Last call, Add to Titipan, dan sejenisnya) boleh Inggris. Kode, nama variabel, commit, dan komentar dalam Inggris.
5. Tidak ada angka, testimoni, atau klaim palsu. Contoh wajib berlabel "contoh".
