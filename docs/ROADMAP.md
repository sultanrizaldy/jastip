# Roadmap

> Status: **v0.3**. Sumber utama: [PRD.md](./PRD.md) bagian 6 (pemetaan fitur) dan bagian 7 (fase). Dokumen ini memecah fase menjadi urutan kerja yang bisa dieksekusi.
> Ukuran adalah perbandingan relatif (S < M < L < XL), **bukan janji tanggal**.
> **Tidak ada payment gateway di fase mana pun.** Pembayaran dikelola pemilik (transfer atau QRIS) dan dicatat manual.

## 1. Ringkasan fase

| Fase | Ukuran | Isi | Kriteria selesai |
|---|---|---|---|
| **F0 Fondasi** | S | Scaffold Next.js, TypeScript strict, Tailwind v4 + token dari DESIGN.md, lint, CI, proyek Supabase, migrasi awal, deploy preview. File lama ke `legacy/` | `main` otomatis terdeploy, CI hijau |
| **F1 Katalog dan Titipan** | L | Skema + RLS, impor Sheet, beranda, katalog + filter + pencarian dasar, halaman produk, Titipan ke WhatsApp, favorit lokal, SEO, admin dasar (login, CRUD, uploader, aksi massal, impor/ekspor CSV), cutover | Lighthouse mobile ≥ 90, filter bisa dibagikan, admin tambah produk dari HP < 2 menit, alur ≤ 3 tap teruji, domain utama menuju v2. **Rilis pertama, menggantikan v1** |
| **F2 Marketing dan pertumbuhan** | M–L | Modul marketing + editor, `/bio`, kartu share, link UTM, promosi dan harga, search overlay, brand dan koleksi, status stok, penanda ring, dashboard ringkas | Admin membuat kampanye lengkap tanpa developer, klik WhatsApp per kanal terlihat |
| **F3 Semi-commerce** | XL | Pesanan tercatat, nomor order, halaman status, batch dan pre-order, pembayaran manual dicatat, inbox pesanan, audit log, notifikasi WhatsApp templat, privasi | Pembeli melihat status tanpa bertanya, admin memproses dari inbox, tidak ada pesanan hilang |
| **F4 Pelanggan dan operasional lanjutan** | L–XL | Akun pelanggan, riwayat dan pesan ulang, ulasan terverifikasi, ongkir dan resi (opsional), WhatsApp otomatis (opsional), peran multi-admin, laporan | Pelanggan langganan memesan ulang tanpa isi ulang data, tim bekerja dengan peran berbeda |
| **F5 Skala** | terbuka | Segmentasi, loyalitas, broadcast, blog, rekomendasi, PWA, multi-penjual | Berdasarkan data F2–F4 |

**v2 = F0–F3.** F4 dan F5 dianggap v3 dan perlu pembaruan `CLAUDE.md` (akun pelanggan) sebelum dimulai.

## 2. Aturan kerja

1. Satu fase, satu hasil yang bisa dirilis dan diukur. Fase berikutnya dimulai setelah kriteria selesai fase sebelumnya terpenuhi.
2. **Desain dulu.** Layar yang belum didesain (kolom "Desain" di PRD bagian 6) dirancang di canvas dan **disetujui pemilik** sebelum dibangun. Ini aturan tetap di `CLAUDE.md`.
3. Skema database berubah hanya lewat migrasi dan pembaruan [DATA_MODEL.md](./DATA_MODEL.md).
4. Setiap PR kecil dan terfokus, lulus `typecheck`, `lint`, `test`, dan memenuhi definisi selesai di [TESTING.md](./TESTING.md) bagian 10.
5. Pemilik yang merge. Claude hanya push ke branch kerja dan membuka PR.
6. Urutan F2 dan F3 bisa ditukar bila pesanan tercatat lebih mendesak daripada marketing.

## 3. Rincian kerja

Kode epik: **E{fase}.{nomor}**. Ketergantungan ditulis di kolom terakhir. "Desain" menunjukkan apakah layarnya sudah ada di canvas (✔) atau harus dirancang dan disetujui dulu (○).

### F0 · Fondasi

| Epik | Pekerjaan | Dokumen | Desain | Bergantung pada |
|---|---|---|---|---|
| E0.1 | Pindahkan file lama ke `legacy/`, tanpa mengubah perilakunya | MIGRATION | n/a | – |
| E0.2 | Scaffold Next.js (App Router), TypeScript strict, pnpm, ESLint, Prettier | ARCHITECTURE §5 | n/a | E0.1 |
| E0.3 | Tailwind v4 + blok `@theme` dari DESIGN.md, font (Cormorant, Hanken Grotesk, Reenie Beanie) lewat `next/font` | DESIGN §2–3 | ✔ | E0.2 |
| E0.4 | Proyek Supabase (staging dan produksi), CLI, `supabase/migrations`, `seed.sql`, `db:types` | DATA_MODEL, DEPLOYMENT | n/a | E0.2 |
| E0.5 | CI GitHub Actions: typecheck, lint, test, build, pemindaian rahasia | TESTING §9 | n/a | E0.2 |
| E0.6 | Vercel: preview per PR, produksi dari `main`, variabel lingkungan | DEPLOYMENT | n/a | E0.2, E0.4 |
| E0.7 | Header keamanan dan CSP dasar, `.env.example` | SECURITY §7, §10 | n/a | E0.2 |
| E0.8 | Sentry dan Vercel Analytics | ARCHITECTURE | n/a | E0.6 |

**Selesai bila:** `main` otomatis terdeploy, CI hijau, halaman kosong memakai token desain.

### F1 · Katalog dan Titipan

| Epik | Pekerjaan | Dokumen | Desain | Bergantung pada |
|---|---|---|---|---|
| E1.1 | Migrasi 0001–0007: admins, taxonomy, products, varian, gambar, settings, `import_runs`, view publik, RLS, trigger | DATA_MODEL §4–9 | n/a | F0 |
| E1.2 | Uji RLS otomatis di CI | TESTING §3.2 | n/a | E1.1 |
| E1.3 | Pustaka dasar: `lib/format.ts`, `lib/pricing.ts`, `lib/whatsapp.ts`, skema Zod, `lib/queries/*` | ARCHITECTURE §5–6 | n/a | E1.1 |
| E1.4 | Komponen dasar: tombol, chip, input, kartu produk, tag diskon, polaroid, stiker, skeleton | DESIGN §4 | ✔ | E0.3 |
| E1.5 | Layout publik: header, footer, menu, announcement bar | DESIGN §5 | ✔ | E1.4 |
| E1.6 | Beranda (versi F1: hero statis dari data, rak produk, kategori, FAQ, "Follow along") | DESIGN §5 | ✔ | E1.3, E1.5 |
| E1.7 | Katalog: filter, sort, pencarian dasar, filter di URL, paginasi/infinite | DESIGN §5 | ✔ | E1.3, E1.5 |
| E1.8 | Halaman produk: galeri, rincian harga, ukuran, Share, produk serupa | DESIGN §5 | ✔ | E1.3, E1.5 |
| E1.9 | Titipan: Zustand + persist, drawer/sheet, pesan WhatsApp, layar "WhatsApp tidak terbuka?" | ORDERS §2 | ✔ | E1.4 |
| E1.10 | Favorit lokal dan halaman Saved | PRD C/A | ○ | E1.4 |
| E1.11 | SEO: metadata, JSON-LD, sitemap, robots, OG default, redirect slug | SEO | n/a | E1.8 |
| E1.12 | Admin: login magic link, layout, daftar produk, filter tersimpan | ADMIN §4, §6, §18 | ✔ disetujui (A1, A2, A11) | E1.1 |
| E1.13 | Admin: tambah cepat dan editor produk, unggah foto + pipeline gambar | ADMIN §6, §18 | ✔ disetujui (A3, A4) | E1.12 |
| E1.14 | Admin: brand, kategori, tag, aksi massal dengan pratinjau dan undo | ADMIN §6, §18 | aksi massal ✔ disetujui (A2, A6), brand/kategori/tag ○ | E1.12 |
| E1.15 | Admin: impor dan ekspor CSV | ADMIN §6, §18 | ✔ disetujui (A6) | E1.13 |
| E1.16 | Skrip `import:sheet` dan laporan, impor ke staging | MIGRATION | n/a | E1.1 |
| E1.17 | Halaman 404, error, loading, kosong, habis stok | DESIGN §5.8 | ✔ | E1.4 |
| E1.18 | Analytics ringan (event dasar) dan kebijakan privasi/Syarat awal | ANALYTICS, SECURITY §9 | ○ | E1.6 |
| E1.19 | Hardening: uji a11y, Lighthouse CI, uji in-app browser IG/TikTok, anggaran bundel | TESTING | n/a | semua |
| E1.20 | Cutover: impor produksi, redirect, arsip v1 | MIGRATION §10 | n/a | E1.19 |

**Status build (kode di PR yang sedang ditinjau):**

| Epik | Status | Catatan |
|---|---|---|
| E1.1–E1.3, E1.16 | ✔ kode, diuji di Postgres lokal | Belum dijalankan terhadap proyek Supabase asli |
| E1.4–E1.9, E1.11, E1.17 | ✔ kode dan uji | Diuji dengan data contoh (`JASTIP_FIXTURES=1`) |
| E1.10 Favorit | ◐ tombol hati di kartu dan produk; **halaman Saved belum** | Layar Saved belum didesain |
| E1.12, E1.13, E1.15 | ✔ kode dan uji | Login, simpan, unggah foto, dan impor sungguhan menunggu Supabase |
| E1.14 | ✔ aksi massal, brand/kategori/tag, tampilan tersimpan | Layar brand/kategori/tag dibangun dengan pola A2 tanpa desain khusus: **perlu ditinjau pemilik** |
| E1.18 | ◐ Vercel Analytics + Speed Insights (lapis performa) | Event bisnis adalah F2 (ANALYTICS §2). **Kebijakan privasi dan Syarat belum**: butuh desain dan tinjauan hukum |
| E1.19 | ◐ a11y, bundel, Lighthouse CI, uji in-app (emulasi UA) ada | Bundel 156 KB vs target 150 KB (TESTING §6). Uji di aplikasi IG/TikTok sungguhan dan Lighthouse pada produksi belum |
| E1.20 | ○ menunggu Supabase dan domain | Prasyarat dan urutan di MIGRATION §10 |

**Selesai bila:** semua kriteria F1 di PRD bagian 7 terpenuhi. Rilis ini menggantikan v1.

### F2 · Marketing dan pertumbuhan

| Epik | Pekerjaan | Dokumen | Desain | Bergantung pada |
|---|---|---|---|---|
| E2.1 | Migrasi 0101–0105: koleksi, batch, modul marketing, promosi, `events`, `daily_stats`, `utm_links`, FAQ, halaman statis | DATA_MODEL | n/a | F1 |
| E2.2 | Konten berjadwal (`revalidate: 60`, `revalidateTag`) dan fungsi "tayang pada waktu T" | ARCHITECTURE §7 | n/a | E2.1 |
| E2.3 | Modul beranda: announcement, hero (template A/B/C), banner, highlight | MARKETING §3 | ✔ | E2.2 |
| E2.4 | Editor marketing di admin + pratinjau + penjadwalan | ADMIN §7 | ✔ A7–A8 | E2.3 |
| E2.5 | `/bio` dan editor tombol | MARKETING §3 | ✔ | E2.2 |
| E2.6 | Link kampanye `/go/{kode}`, UTM, baris "Source" di pesan WhatsApp | MARKETING, ANALYTICS | ✔ A8 | E2.1 |
| E2.7 | Kartu share dengan `next/og` (story, feed, preview link) | MARKETING §3 | ✔ | E1.8 |
| E2.8 | Promosi dan harga efektif, label otomatis, "Last call" | MARKETING §4 | ✔ A9 | E2.1 |
| E2.9 | Koleksi sebagai kampanye, halaman brand, halaman koleksi | MARKETING §6 | ◐ admin ✔ A9 (belum dibangun), publik ✔ S2 dibangun (koleksi berakhir 404, tidak ada banner "sudah berakhir") | E2.1 |
| E2.10 | Search overlay (FTS + pg_trgm, saran, terpopuler) | PRD A7 | ✔ S1 disetujui, dibangun | E1.7 |
| E2.11 | Status stok per produk dan varian, "Notify me" | PRD B6 | ✔ | E2.1 |
| E2.12 | Penanda ring di editor foto dan render di publik | ADMIN §6, DESIGN | ✔ | E1.13 |
| E2.13 | Pengaturan (WhatsApp, sosial, info toko), FAQ dan halaman statis | ADMIN §11 | ✔ S4 publik dan S5 admin (pengaturan, FAQ, halaman statis dengan kunci tinjauan hukum); layar brand/kategori/tag sudah ada sejak F1 | E2.1 |
| E2.14 | Dashboard ringkas (klik per kanal, produk terpopuler) | ADMIN §5, ANALYTICS | ✔ A1 | E2.6 |
| E2.15 | Filter ukuran terstruktur dan "terakhir dilihat" | PRD A11, A10 | ◐ S3 dibangun: filter ukuran, Tersimpan, terakhir dilihat; kartu "Ukuran ..." menunggu kolom ukuran di view | E2.1 |

**Status build F2 (branch `claude/f2-marketing`):**

| Epik | Status | Catatan |
|---|---|---|
| E2.1 | ✔ migrasi 0101–0105 + tes RLS di Postgres lokal | Belum dijalankan terhadap Supabase asli. Catatan implementasi ada di DATA_MODEL §5.5 |
| E2.2 | ✔ aturan tayang (`lib/marketing/schedule.ts`), `revalidate: 60`, batas jumlah tayang | Editor admin memanggil `revalidateTag(marketing)` |
| E2.3 | ✔ announcement, hero A/B/C, banner, highlight di beranda | Di mode contoh isinya dari fixture |
| E2.4 | ✔ editor announcement, hero, banner, highlight, `/bio` dengan jadwal, urutan, batas tayang, unggah foto | Pratinjau terpisah belum ada: hasilnya dilihat di situs |
| E2.5 | ✔ halaman `/bio` + editor tombol | Klik dicatat (`bio_click`) |
| E2.6 | ◐ link kampanye `/go/{kode}` + pembuat link + salin + QR PNG dan SVG + klik 7 dan 30 hari; pelacak klien anonim (`page_view`, `product_view`, `wa_click`, `share`, `bio_click`, `banner_click`) dengan UTM sesi 30 menit dan dukungan DNT dan GPC | **Belum:** baris "Source" di pesan WhatsApp, event `search` dan `follow_click`, kata kunci tanpa hasil. Pelacak dimuat saat browser idle (maks 4 dtk), jadi pengunjung yang pergi sebelum itu tidak tercatat |
| E2.7 | ✔ kartu share story, feed, link preview; tombol di produk dan admin | Font Cormorant, Hanken, Reenie dibundel di `src/assets/fonts` |
| E2.8 | ◐ promosi potongan harga (persen atau nominal; cakupan semua, brand, kategori, koleksi manual, produk; prioritas; tumpuk; jadwal; pratinjau dampak dan tabrakan) dihitung di server pada setiap pembacaan harga | **Belum:** promo fee (gratis fee, potongan fee) menunggu Titipan F3; label otomatis "Last call"; peringatan harga di bawah harga toko + fee. Urutan dan filter harga di katalog masih memakai `effective_price` dari view, jadi belum memperhitungkan promosi |
| E2.9 | ◐ editor koleksi (manual dan pintar, jadwal, SEO), halaman koleksi dan brand | **Belum:** unggah sampul koleksi; koleksi berakhir 404 tanpa banner "sudah berakhir"; cakupan promosi "koleksi" hanya mengenali koleksi manual |
| E2.10 | ✔ search overlay | |
| E2.11 | ◐ "Notify me" lewat WhatsApp, tanpa menyimpan nomor | Pencatatan permintaan restock (tabel `restock_requests`) ada di F3 karena memuat data pribadi |
| E2.12 | ✔ editor ring dan catatan di admin, render publik | Satuan DB per mil; publik memakai persen |
| E2.13 | ✔ FAQ, halaman statis (kunci tinjauan hukum), pengaturan toko dan sosial | Teks Privasi dan Syarat belum ada: butuh tinjauan hukum |
| E2.14 | ◐ dashboard: klik WA 7 dan 30 hari, sesi, tingkat klik WA, per kanal, produk paling diminati, kampanye, klik modul marketing, ringkasan modul tayang | **Belum:** kartu batch dan "perlu tindakan" (F3), kesehatan katalog lanjutan, aktivitas. Rekap hari ini dan kemarin dihitung ulang saat dashboard dibuka; belum ada job harian |
| E2.15 | ◐ filter ukuran, Tersimpan, terakhir dilihat | Kartu "Ukuran ..." menunggu kolom ukuran di view |

**Selesai bila:** admin membuat kampanye lengkap tanpa developer dan klik WhatsApp per kanal terlihat.

### F3 · Semi-commerce

| Epik | Pekerjaan | Dokumen | Desain | Bergantung pada |
|---|---|---|---|---|
| E3.1 | Migrasi 0201–0205: customers, orders, order_items, order_events, payments, promo_codes, restock_requests, notification_log, audit_log | DATA_MODEL | n/a | F2 |
| E3.2 | `estimate_cart`, `next_order_number`, trigger transisi status, uji | ORDERS §3–4 | n/a | E3.1 |
| E3.3 | `createOrder` (server action): validasi, batas laju, idempotensi, snapshot | ORDERS §3, SECURITY §8 | n/a | E3.2 |
| E3.4 | Alur Titipan versi F3: data pembeli, persetujuan, pesan WhatsApp dengan nomor order | ORDERS §3 | ○ | E3.3 |
| E3.5 | Halaman status pesanan (`public_token`), ubah dan batalkan | ORDERS §3 | ○ | E3.3 |
| E3.6 | Inbox pesanan admin, detail, konfirmasi stok dan harga per barang | ADMIN §10, ORDERS §4–5 | ○ | E3.3 |
| E3.7 | Pembayaran dikelola pemilik: instruksi, unggah bukti, verifikasi, DP, pelunasan, refund manual | ORDERS §6 | ○ | E3.6 |
| E3.8 | Batch dan pre-order, daftar belanja | ORDERS §8 | ○ | E3.6 |
| E3.9 | Pemenuhan: serah terima dan kurir manual, templat WhatsApp satu ketukan, `notification_log` | ORDERS §7, §10 | ○ | E3.6 |
| E3.10 | Kode promo | ORDERS §9 | ○ | E3.3 |
| E3.11 | Audit log dan layar riwayat | ADMIN §12 | ○ | E3.1 |
| E3.12 | Cek pesanan tanpa kata sandi, notifikasi restock, panduan ukuran | PRD K2, G8, B10 | ○ | E3.5 |
| E3.13 | Privasi: kebijakan, persetujuan, anonimkan pelanggan, retensi otomatis | SECURITY §9 | ○ | E3.1 |
| E3.14 | PITR, latihan pemulihan, uji beban, tinjauan hukum | SECURITY §12, TESTING §6 | n/a | E3.13 |
| E3.15 | **Lapisan penyimpanan**: antarmuka tunggal (`src/lib/storage/*`) untuk unggah, hapus, URL publik, dan URL bertanda tangan, dengan implementasi Supabase Storage. Semua pemanggil `.storage.from(...)` dipindah ke sana | ARCHITECTURE §Storage | n/a | E3.6 |
| E3.16 | **R2/S3 (opsional)**: implementasi kedua lewat presigned URL dari server (kunci tidak pernah di klien), CORS, `remotePatterns`, skrip pindah data. Dikerjakan hanya bila biaya transfer gambar terasa | ARCHITECTURE §Storage, SECURITY | n/a | E3.15 |

**Selesai bila:** pembeli melihat status tanpa bertanya, admin memproses dari inbox, tidak ada pesanan hilang bila WhatsApp gagal terbuka.

**Status F3 (branch `claude/f3-orders`, belum di-merge):** ✓ selesai dan teruji · ◐ sebagian · ○ belum.

| Epik | Status | Catatan |
|---|---|---|
| E3.1 | ✓ | Migrasi 0201–0205, tes RLS (32 + 11 asersi). Tes jalan di Postgres lokal, belum di Supabase asli |
| E3.2 | ✓ | `next_order_number`, trigger transisi, `claim_promo_code`. **`estimate_cart` ditulis di TypeScript (`lib/orders/estimate.ts`), bukan SQL**, supaya satu sumber kebenaran dengan `lib/pricing.ts` |
| E3.3 | ✓ | `createOrder`: validasi Zod, batas laju (di memori, upaya terbaik), idempotensi, harga dihitung ulang di server, rollback bila gagal |
| E3.4 | ✓ | Titipan tiga langkah (keranjang, data pembeli, terkirim), kode promo, persetujuan privasi |
| E3.5 | ◐ | Halaman status, unggah bukti, batal oleh pembeli. Ubah isi pesanan oleh pembeli belum ada |
| E3.6 | ✓ | Inbox bertab dengan pencarian, detail, konfirmasi per barang, total terkonfirmasi otomatis |
| E3.7 | ◐ | Catat pembayaran, verifikasi/tolak bukti, refund dan kredit, bukti lewat URL bertanda tangan. Pengaturan rekening dan batas bayar ada (`/admin/pengaturan/pembayaran`, pemilik saja). Unggah gambar QRIS belum ada |
| E3.8 | ✓ | Layar batch (daftar, buat, buka, tutup) dan daftar belanja per brand dan model (O4). Opsi O4.2 "announcement otomatis" dan "tutup otomatis" belum ada: butuh kolom baru. Tanpa itu, batch yang lewat waktu tutup tidak lagi diterima pembeli karena pengecekan memakai `closes_at` |
| E3.9 | ◐ | Templat WhatsApp satu ketukan + `notification_log`. Resi kurir dan serah terima belum ada layarnya |
| E3.10 | ✓ | Kode promo bekerja di checkout, dan layar admin kode promo (O5.3–O5.4) membuat dan mengubahnya. Promosi pendamping kode selalu nonaktif supaya tidak mengubah harga katalog |
| E3.11 | ◐ | `audit_log` terisi lewat trigger. Layar riwayat belum ada |
| E3.12 | ⏸ | Ditunda atas keputusan pemilik. Dikerjakan sebelum F3 dianggap selesai |
| E3.13 | ⏸ | Sebagian jadi, sisanya ditunda atas keputusan pemilik. Anonimkan pelanggan jadi (migrasi 0206, layar O5.2, bukti bayar ikut dihapus). Retensi otomatis belum ada. Teks Privasi dan Syarat butuh tinjauan hukum pemilik |
| E3.14 | ⏸ | Ditunda atas keputusan pemilik. Wajib sebelum menerima pesanan sungguhan: aktifkan PITR, latih pemulihan, uji beban, tinjau teks hukum. Butuh proyek Supabase asli |
| E3.15 | ✓ | Antarmuka `StorageDriver` di `src/lib/storage/*` dengan driver Supabase. Semua pemanggil (foto produk, marketing, bukti bayar, anonimkan pelanggan, impor Sheet) lewat sana. Unggah foto kini memakai URL bertanda tangan dari server (`requestUploadTarget`), bukan RLS dari browser. Belum diuji di Supabase asli |
| E3.16 | ◐ | Driver S3/R2 jadi (`STORAGE_DRIVER=s3`, presigned PUT, `aws4fetch`, dua bucket terpisah) dan teruji dengan tes unit. Belum diuji ke R2 asli, dan skrip pindah data file lama belum ada. Langkah pasang di DEPLOYMENT §3.4 |

Rancangan O3–O5 sudah disetujui dan mencakup pembayaran, batch, pelanggan, dan kode promo. Yang belum punya rancangan: layar riwayat audit log. Form pengaturan pembayaran memakai pola layar Pengaturan yang sudah disetujui. Rancang dan setujui dulu sebelum dibangun.

### F4 dan F5

Tidak dipecah sekarang. Akan dirinci setelah F3 berjalan dan data nyata tersedia. Daftar fitur dan keterkaitannya ada di PRD bagian 6 dan 7.

## 4. Jalur kritis dan risiko

| Risiko | Dampak | Penanganan |
|---|---|---|
| Layar admin sederhana belum dirancang | Menahan sebagian E1.14 | Rancangan inti A0–A11 sudah disetujui. Layar sederhana yang tersisa (brand, kategori, tag, FAQ, batch, pelanggan) mengikuti pola yang ada |
| Foto lama di URL eksternal hilang | Produk tanpa foto saat impor | Laporan impor, `--retry-images`, unggah manual |
| In-app browser IG/TikTok menahan link | Pembeli tidak sampai ke WhatsApp | Layar "WhatsApp tidak terbuka?", uji manual di perangkat |
| Anggaran JS 150 KB terlampaui | Lighthouse turun | Server Component dulu, CSS untuk animasi, pantau di CI |
| Data pribadi mulai disimpan di F3 | Kewajiban perlindungan data | Tinjauan hukum sebelum rilis F3 |
| Satu orang mengelola semuanya | Kelelahan dan antrean pesanan | Alat admin cepat dari HP, batch, templat WhatsApp |

## 5. Pertanyaan yang menahan eksekusi

Daftar lengkap ada di PRD bagian 13. Yang berpengaruh pada F0–F1:

1. Konfirmasi pemetaan kategori impor (Shoes→Sneakers, Slipper→Slippers, Bag→Bags, Shirt→Baju, Wallet→Dompet).
2. Domain produksi dan proyek Supabase/Vercel (akun siapa yang membuat).
3. Handle Instagram dan TikTok (sementara `@handle.kamu`, berlabel contoh).
4. Rancangan admin A0–A11 disetujui.
