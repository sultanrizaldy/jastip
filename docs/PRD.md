# PRD — Jastip Premium v2 (Rebuild)

> Status: **Draft v0.3** · Bahasa: Indonesia · Owner: Sultan
> Dokumen terkait: [Indeks dokumen](./README.md) · [ARCHITECTURE](./ARCHITECTURE.md) · [DATA_MODEL](./DATA_MODEL.md) · [DESIGN](./DESIGN.md) · [ADMIN](./ADMIN.md) · [ORDERS](./ORDERS.md) · [MARKETING](./MARKETING.md) · [ROADMAP](./ROADMAP.md) · [../CLAUDE.md](../CLAUDE.md)
>
> Perubahan dari v0.2: **payment gateway dibatalkan permanen** (pemilik mengelola pembayaran sendiri). Ditambah domain Promosi, kemampuan admin untuk update katalog massal, dan bagian 2.3 "Kemampuan yang harus dimiliki admin". Spesifikasi lengkap admin ada di [ADMIN.md](./ADMIN.md).

---

## 1. Latar belakang

Jastip Premium adalah jasa titip Jakarta Premium Outlet (JPO). Versi 1 berupa satu file `index.html` yang membaca data dari Google Sheet lewat Apps Script. Pesanan dikirim lewat WhatsApp dan diproses manual.

| Masalah v1 | Dampak |
|---|---|
| Apps Script butuh 1–3 detik per request, tanpa indeks atau query | Halaman lambat, sulit menambah filter dan search |
| Seluruh katalog diunduh ke browser, lalu difilter di client | Tidak scalable untuk ribuan produk |
| Foto dari URL eksternal tanpa pipeline optimasi | LCP buruk, foto sering gagal dimuat |
| Admin mengedit lewat spreadsheet | Rawan salah kolom, tanpa validasi, tanpa upload foto |
| Satu file monolit 3.300 baris | Sulit dirawat dan diuji |
| Tidak ada URL per produk | Tidak bisa dibagikan, tidak terindeks Google |
| Pesanan hanya hidup di chat WhatsApp | Tidak ada riwayat, status, atau data untuk dianalisis |

## 2. Visi dan tujuan

**Visi:** web jastip yang terasa dan bekerja sebanding dengan web e-commerce profesional lainnya: cepat, rapi, mudah dipercaya, mudah dipakai dari HP, dan mudah dikelola oleh tim kecil.

### 2.1 Apa arti "semi" e-commerce

Jastip beda dari toko biasa: harga dan stok barang outlet berubah dan **harus dicek admin di toko sebelum pesanan pasti**. Karena itu:

> **Pesanan dicatat oleh sistem, dikonfirmasi oleh manusia.**

| Dikerjakan sistem (otomatis) | Dikonfirmasi admin (manual) |
|---|---|
| Katalog, pencarian, filter, harga dibanding e-commerce | Stok dan ukuran di toko |
| Keranjang ("Titipan"), pembuatan pesanan, nomor order | Harga final jika berubah |
| Status pesanan yang bisa dilacak pembeli | Pembelian barang di JPO |
| Instruksi pembayaran, pengingat, notifikasi | Menerima dan mencatat pembayaran (pemilik yang mengelola, tanpa payment gateway) |
| Ringkasan dan laporan untuk admin | Pengiriman atau serah terima |

Pembayaran selalu **setelah stok dikonfirmasi**, dan **dikelola langsung oleh pemilik** (transfer bank atau QRIS). Sistem tidak memproses uang: hanya menampilkan instruksi, menerima bukti bayar, dan mencatat status. Tidak ada payment gateway, sekarang maupun nanti.

### 2.2 Tujuan terukur

1. **Cepat:** LCP < 2,0 dtk di 4G (Moto G Power, Lighthouse mobile).
2. **Scalable:** mulus dengan ≥ 5.000 produk tanpa mengubah arsitektur.
3. **Mudah dikelola:** admin menambah produk beserta foto dari HP dalam < 2 menit.
4. **Mudah dibagikan:** setiap produk punya URL sendiri dengan preview yang bagus untuk IG, TikTok, dan WA.
5. **Konversi:** dari lihat produk sampai pesanan terkirim ≤ 3 tap.
6. **Terpercaya:** pembeli selalu tahu status pesanannya tanpa harus bertanya (mulai Fase 3).
7. **Terukur:** setiap kanal (IG, TikTok, WA) bisa dilacak sampai ke pesanan (mulai Fase 2).

### 2.3 Kemampuan yang harus dimiliki admin

Syarat utama dari pemilik: **marketing, promosi, dan update katalog dilakukan sendiri dari web, tanpa developer.**

| Kebutuhan | Yang bisa dilakukan admin | Fase |
|---|---|---|
| **Update katalog** | Tambah, ubah, duplikat, sembunyikan, jadwalkan produk. Upload banyak foto dari kamera HP. Edit harga dan status massal. Impor dan ekspor CSV. Kelola brand, kategori, tag, koleksi | F1 |
| **Marketing** | Announcement bar, hero slide, banner promo, highlight circle, halaman `/bio`, kartu share, link kampanye (UTM), WhatsApp channel | F2 |
| **Promosi** | Harga promo produk berjadwal, promo fee (mis. gratis fee di atas Rp1,5jt), badge otomatis dan manual, countdown batch, koleksi kampanye, kode promo | F2–F3 |
| **Konten** | FAQ, halaman statis, poin kepercayaan, template pesan WhatsApp | F2 |
| **Pesanan** | Inbox pesanan, konfirmasi stok, catat pembayaran, ubah status, kirim notifikasi WhatsApp | F3 |
| **Pengaturan dan tim** | Nomor WhatsApp, handle sosial, info toko, undang admin, atur peran | F2–F4 |
| **Pemantauan** | Dashboard ringkas, klik per kanal, produk paling diminati, audit log | F2–F4 |

## 3. Prinsip produk

1. **Foto dan harga dulu.** Foto besar, harga akhir jelas, hemat dibanding e-commerce terlihat.
2. **Mobile dulu.** Hampir semua pembeli datang dari HP. Desain dan uji di 375 px lebih dulu.
3. **WhatsApp tetap jalur utama.** Pembeli Indonesia nyaman bernegosiasi di chat. Sistem melengkapi WhatsApp, tidak menggantikannya.
4. **Jujur.** Tanpa testimoni, angka, atau klaim yang tidak bisa dibuktikan.
5. **Satu fase, satu hasil yang bisa dipakai.** Setiap fase berakhir dengan sesuatu yang bisa dirilis dan diukur.
6. **Desain tidak boleh generik.** Lihat [DESIGN.md](./DESIGN.md). Layar yang belum didesain tidak dibangun sebelum disetujui.

## 4. Persona

| Persona | Siapa | Kebutuhan utama |
|---|---|---|
| **Pembeli baru** | 16–30 tahun, datang dari link bio IG atau video TikTok | Lihat foto cepat, tahu harga akhir, yakin ini terpercaya, pesan tanpa ribet |
| **Pembeli langganan** | Remaja sampai ibu muda yang sudah pernah titip | Lihat barang baru lebih dulu, pesan ulang cepat, tahu status pesanan |
| **Admin** | Sultan dan tim, sering input dari HP di JPO | Form cepat, upload foto dari kamera, toggle status, inbox pesanan |
| **Pemilik** | Sultan | Ringkasan penjualan, produk paling diminati, kanal yang menghasilkan |

## 5. Alur transaksi

### 5.1 Fase 1–2: pesan lewat WhatsApp
1. **Temukan:** pembeli membuka link IG/TikTok, masuk `/bio`, beranda, atau halaman produk.
2. **Pilih:** filter katalog, buka produk, isi ukuran atau catatan, tambah ke Titipan.
3. **Kirim:** tap "Send to admin via WhatsApp". WhatsApp terbuka dengan pesan terformat. Admin membalas dan memproses di luar sistem.

### 5.2 Fase 3 dan seterusnya: pesanan tercatat
```
Titipan ──kirim──▶ Submitted ──admin cek──▶ Stock checked ──▶ Awaiting payment
                       │                        │ (sebagian / ditolak)        │
                       ▼                        ▼                             ▼
                   Cancelled               Partially confirmed             Paid
                                                                              │
        Completed ◀── Delivered / Picked up ◀── Packed ◀── Purchased at JPO ◀┘
```

- Pesanan tersimpan di database **sebelum** WhatsApp dibuka, jadi tidak hilang kalau chat gagal.
- Pembeli menerima nomor order dan tautan status. Admin menerima pesanan di inbox.
- Setiap perubahan status memicu pesan WhatsApp templat (admin kirim sekali tap di F3, otomatis di F4 bila API WhatsApp dipakai).
- Cabang: dibatalkan pembeli, ditolak karena stok habis, sebagian dikonfirmasi, refund atau kredit toko (dicatat manual). Detail status dan aturan ada di [ORDERS.md](./ORDERS.md).
- Pembayaran dikelola pemilik: pembeli transfer atau bayar QRIS, mengunggah bukti, admin menandai lunas.

## 6. Pemetaan fitur

Kode fase: **F0** Fondasi · **F1** Katalog dan Titipan · **F2** Marketing dan pertumbuhan · **F3** Semi-commerce · **F4** Pelanggan dan operasional lanjutan · **F5** Skala.
Kolom "Desain": ✔ sudah ada di canvas, ○ belum (harus dirancang dan disetujui sebelum dibangun).

### A. Penemuan dan katalog
| ID | Fitur | Fase | Desain |
|---|---|---|---|
| A1 | Beranda: hero, highlight, rak produk, kategori, FAQ | F1 | ✔ |
| A2 | Katalog dengan filter (kategori, brand, harga, diskon), sort, filter tersimpan di URL | F1 | ✔ |
| A3 | Pencarian dasar (Postgres FTS + typo lewat `pg_trgm`) | F1 | ○ |
| A4 | Mega menu dan navigasi | F1 | ✔ |
| A5 | Perbandingan "Save N% vs online" dan Best Savings | F1 | ✔ |
| A6 | Rekomendasi "You might also like" (merek atau kategori sama) | F1 | ✔ |
| A7 | Search overlay: autocomplete, pencarian terakhir, saran saat kosong | F2 | ○ |
| A8 | Halaman brand | F2 | ○ |
| A9 | Koleksi dan landing kampanye (tujuan hero dan banner) | F2 | ○ |
| A10 | Terakhir dilihat | F2 | ○ |
| A11 | Filter ukuran dan warna terstruktur (butuh data ukuran) | F2 | ✔ (warna) |
| A12 | Rekomendasi berbasis perilaku | F5 | ○ |

### B. Halaman produk
| ID | Fitur | Fase | Desain |
|---|---|---|---|
| B1 | Galeri banyak foto, zoom, ukuran foto responsif | F1 | ✔ |
| B2 | Rincian harga (e-commerce, label toko, diskon toko, fee, total) | F1 | ✔ |
| B3 | Catatan ukuran untuk admin ("Size / note for admin") | F1 | ✔ |
| B4 | Tombol "Ask admin about this item" ke WhatsApp | F1 | ✔ |
| B5 | SEO: metadata, JSON-LD `Product`, sitemap | F1 | n/a |
| B6 | Status stok: sold out, "Notify me", restock | F2 | ✔ |
| B7 | Share: WhatsApp, IG Story, TikTok (simpan kartu), copy link | F2 | ✔ |
| B8 | Penanda ring di foto (lingkaran di label diskon asli) | F2 | ✔ |
| B9 | Pilihan ukuran terstruktur dengan stok per ukuran | F3 | ○ |
| B10 | Panduan ukuran | F3 | ○ |
| B11 | Ulasan dan rating dari pembeli terverifikasi (hanya dari pesanan nyata) | F4 | ○ |

### C. Titipan (keranjang) dan pesanan
| ID | Fitur | Fase | Desain |
|---|---|---|---|
| C1 | Titipan: drawer desktop, sheet mobile, disimpan lokal | F1 | ✔ |
| C2 | Kirim Titipan ke WhatsApp dengan pesan terformat | F1 | ✔ |
| C3 | Favorit lokal (tanpa login) dan kirim favorit ke WhatsApp | F1 | ○ |
| C4 | Layar "WhatsApp tidak terbuka?" (salin pesan, buka WhatsApp Web) | F1 | ✔ |
| C5 | Pesanan tersimpan di database saat dikirim, nomor order | F3 | ○ |
| C6 | Halaman status pesanan lewat tautan unik | F3 | ○ |
| C7 | Konfirmasi stok dan harga per barang oleh admin (sebagian atau ditolak) | F3 | ○ |
| C8 | Ubah atau batalkan pesanan selama belum dibayar | F3 | ○ |
| C9 | Catatan pembeli, pilihan pickup, alamat pengiriman | F3 | ○ |
| C10 | Batch atau pre-order: tanggal tutup, kuota | F3 | ○ |
| C11 | Pesan ulang dari pesanan lama | F4 | ○ |
| C12 | Voucher dan kode promo | F4 | ○ |

### D. Pembayaran (dikelola pemilik, tanpa payment gateway)
| ID | Fitur | Fase | Desain |
|---|---|---|---|
| D1 | Instruksi pembayaran (rekening, QRIS statis) dan unggah bukti bayar oleh pembeli | F3 | ○ |
| D2 | Pencatatan pembayaran oleh admin: terima, sebagian, lunas, ditolak | F3 | ○ |
| D3 | Bukti pesanan (ringkasan atau PDF sederhana) yang bisa dibagikan | F3 | ○ |
| D4 | Pencatatan refund atau kredit toko secara manual | F3 | ○ |
| D5 | DP dan pelunasan untuk barang mahal, dicatat sebagai beberapa pembayaran | F3 | ○ |

### E. Pemenuhan pesanan (fulfillment)
| ID | Fitur | Fase | Desain |
|---|---|---|---|
| E1 | Serah terima langsung di area Alam Sutera, atau kurir pilihan pembeli yang diatur manual | F3 | ○ |
| E2 | Notifikasi status lewat WhatsApp templat (admin kirim sekali tap) | F3 | ○ |
| E3 | Ongkir otomatis (agregator kurir), opsional | F4 | ○ |
| E4 | Resi dan pelacakan pengiriman | F4 | ○ |
| E5 | Notifikasi WhatsApp otomatis (WhatsApp Business API) | F4 | ○ |
| E6 | Kurir instan Jabodetabek | F4 | ○ |

### K. Akun dan hubungan pelanggan
| ID | Fitur | Fase | Desain |
|---|---|---|---|
| K1 | Belanja tanpa akun (guest) | F1 | n/a |
| K2 | Cek pesanan lewat nomor WhatsApp dan kode, tanpa kata sandi | F3 | ○ |
| K3 | Akun pelanggan (masuk lewat WhatsApp OTP atau Google) | F4 | ○ |
| K4 | Riwayat pesanan, alamat tersimpan, favorit lintas perangkat | F4 | ○ |
| K5 | Catatan pelanggan dan segmentasi (langganan, nilai belanja) | F5 | ○ |
| K6 | Poin atau program loyalitas | F5 | ○ |

### G. Marketing dan konten
| ID | Fitur | Fase | Desain |
|---|---|---|---|
| G1 | Modul diatur admin: announcement bar, hero slide, promo banner | F2 | ✔ |
| G2 | Highlight circle (gaya story) dan koleksi | F2 | ✔ |
| G3 | Countdown batch | F2 | ✔ |
| G4 | Halaman `/bio` untuk link di bio IG dan TikTok | F2 | ✔ |
| G5 | Kartu share otomatis: Story 9:16, feed 4:5, link preview | F2 | ✔ |
| G6 | Pembuat link kampanye (UTM) dan QR | F2 | ✔ (mock) |
| G7 | Ajakan gabung WhatsApp channel (drop alert) | F2 | ✔ |
| G8 | Notifikasi restock per produk | F3 | ○ |
| G9 | Testimoni dan ulasan asli di beranda | F4 | ○ |
| G10 | Pixel Meta dan TikTok dengan persetujuan cookie | F4 | ○ |
| G11 | Broadcast WhatsApp atau email ke pelanggan yang setuju | F5 | ○ |
| G12 | Blog dan landing SEO | F5 | ○ |

### L. Promosi dan harga
| ID | Fitur | Fase | Desain |
|---|---|---|---|
| L1 | Harga promo produk berjadwal (mulai dan selesai), tampil sebagai coret dan badge | F2 | ○ |
| L2 | Promo fee: gratis atau potongan fee jastip dengan syarat belanja minimum, dihitung di ringkasan Titipan | F2 | ✔ (banner) |
| L3 | Badge otomatis (New, Last call, Restock, Under 1.5jt) dan badge manual | F2 | ✔ |
| L4 | Kode promo yang dimasukkan pembeli di Titipan dan divalidasi | F3 | ○ |
| L5 | Koleksi kampanye berjadwal (mis. Mega Sale, Bag Edit) | F2 | ○ |
| L6 | Bundle (beli dua, potongan) | F4 | ○ |

### H. Admin (spesifikasi lengkap di [ADMIN.md](./ADMIN.md))
| ID | Fitur | Fase | Desain |
|---|---|---|---|
| H1 | Login (magic link, Supabase Auth) dan sesi aman | F1 | ○ |
| H2 | CRUD produk: info, harga, status, varian, foto, tag, jadwal terbit | F1 | ○ |
| H3 | Uploader banyak foto (kamera HP, urutan, kompresi di klien, penanda ring) | F1 | ○ |
| H4 | CRUD brand, kategori, tag | F1 | ○ |
| H5 | Aksi massal: sembunyikan, tandai habis, ubah kategori, ubah harga | F1 | ○ |
| H6 | Impor sekali dari Google Sheet lama dengan laporan foto gagal | F1 | ○ |
| H7 | Duplikat produk dan "tambah cepat" dari HP (foto, merek, harga, selesai) | F1 | ○ |
| H8 | Impor dan ekspor CSV untuk update katalog massal | F1 | ○ |
| H9 | Editor modul marketing dengan pratinjau dan jadwal (announcement, hero, banner, highlight, `/bio`) | F2 | ○ |
| H10 | Alat penanda ring di foto | F2 | ○ |
| H11 | Pengaturan: handle sosial, nomor WhatsApp, info toko, template pesan | F2 | ✔ (sebagian) |
| H12 | Dashboard ringkas: produk live, klik WhatsApp, kanal, produk diminati | F2 | ○ |
| H13 | Editor FAQ, halaman statis, poin kepercayaan | F2 | ○ |
| H14 | Editor koleksi dan promosi (harga promo, promo fee, badge) | F2 | ○ |
| H15 | Inbox pesanan dan alur status | F3 | ○ |
| H16 | Pencatatan pembayaran | F3 | ○ |
| H17 | Manajemen batch dan stok per ukuran | F3 | ○ |
| H18 | Audit log (siapa mengubah apa) | F3 | ○ |
| H19 | Peran multi-admin (owner, editor, kasir) dan undangan | F4 | ○ |
| H20 | Laporan dan analitik penjualan | F4 | ○ |

### I. Platform dan kualitas
| ID | Fitur | Fase | Desain |
|---|---|---|---|
| I1 | Repo, CI (typecheck, lint, test, build), deploy preview | F0 | n/a |
| I2 | Performa, SEO, aksesibilitas (target di bagian 8) | F1 | n/a |
| I3 | Pemantauan error dan analytics ringan | F1 | n/a |
| I4 | Perlindungan spam: batas laju dan validasi di pengiriman pesanan | F3 | n/a |
| I5 | Cadangan database dan pemulihan | F3 | n/a |
| I6 | Kebijakan privasi, persetujuan data, penghapusan data atas permintaan | F3 | ○ |
| I7 | Aplikasi web yang bisa dipasang (PWA) dan notifikasi push | F5 | ○ |
| I8 | Multi-penjual (beberapa jastiper) | F5 | ○ |

## 7. Fase pengembangan

Ukuran dipakai sebagai perbandingan relatif (S < M < L < XL), bukan janji tanggal.

### F0 · Fondasi (S)
**Tujuan:** repo siap kerja.
**Isi:** scaffold Next.js, TypeScript strict, Tailwind v4 dengan token dari DESIGN.md, lint, CI, proyek Supabase, migrasi awal, deploy preview Vercel. File lama dipindah ke `legacy/`.
**Selesai bila:** `main` otomatis terdeploy dan CI hijau.

### F1 · Katalog dan Titipan (L) — rilis pertama, menggantikan v1
**Tujuan:** pembeli bisa menemukan, memilih, dan mengirim titipan lewat WhatsApp dengan pengalaman yang jauh lebih baik dari v1. Admin mengelola produk tanpa spreadsheet.
**Isi:**
- Skema dan RLS, impor Sheet, foto dipindah ke storage sendiri (H6).
- Publik: beranda, katalog + filter + sort + pencarian dasar, halaman produk, Titipan, favorit lokal, SEO (A1–A6, B1–B5, C1–C4).
- Admin: login, CRUD produk, uploader, brand, kategori, tag, aksi massal, duplikat dan tambah cepat, impor dan ekspor CSV (H1–H5, H7, H8).
- Pemantauan error dan analytics ringan (I3).
- Hardening dan cutover: uji a11y, redirect domain, arsip v1.
**Selesai bila:**
- Lighthouse mobile ≥ 90 (Performance, A11y, SEO). Filter bisa dibagikan lewat URL.
- Admin menambah produk dari HP dalam < 2 menit.
- Alur lihat produk sampai kirim WhatsApp ≤ 3 tap teruji di Playwright.
- Domain utama menuju v2.
**Risiko:** foto lama di URL eksternal hilang saat impor, perlu laporan dan penanganan manual.

### F2 · Marketing dan pertumbuhan (M–L)
**Tujuan:** setiap kampanye di IG atau TikTok punya tempat mendarat dan bisa diukur, tanpa developer.
**Isi:** modul marketing dan editornya (G1–G3, H9), `/bio` (G4), kartu share (G5, B7), link kampanye UTM (G6), ajakan WhatsApp channel (G7), promosi dan harga (L1–L3, L5, H14), pengaturan (H11), FAQ dan halaman statis (H13), search overlay (A7), brand dan koleksi (A8–A9), terakhir dilihat (A10), status stok (B6), penanda ring (B8, H10), dashboard ringkas (H12), filter ukuran terstruktur (A11).
**Selesai bila:** admin membuat kampanye lengkap (banner, hero slide, harga promo, `/bio`, link UTM) tanpa developer, dan klik WhatsApp per kanal terlihat di dashboard.
**Ketergantungan:** F1 selesai. Data tambahan: `image_annotations`, `marketing_modules`, `settings`, `batches` (sebagian).

### F3 · Semi-commerce (XL) — inti dari tujuan baru
**Tujuan:** pesanan dicatat dan bisa dilacak, tetapi konfirmasi tetap manusia.
**Isi:**
- Pesanan tersimpan, nomor order, halaman status, ubah atau batalkan (C5–C9).
- Batch dan pre-order (C10, H17), stok per ukuran (B9).
- Pembayaran dikelola pemilik: instruksi bayar, bukti bayar, pencatatan, DP dan pelunasan, refund manual, bukti pesanan (D1–D5, H16).
- Inbox pesanan untuk admin dengan alur status (H15), audit log (H18), kode promo (L4).
- Pemenuhan: serah terima langsung dan kurir yang diatur manual, notifikasi WhatsApp templat (E1–E2).
- Cek pesanan tanpa kata sandi (K2), notifikasi restock (G8), panduan ukuran (B10).
- Keamanan dan privasi: batas laju, cadangan database, kebijakan privasi (I4–I6).
**Selesai bila:**
- Pembeli melihat status pesanannya tanpa bertanya ke admin.
- Admin memproses pesanan dari inbox tanpa menyalin data dari chat.
- Tidak ada pesanan yang hilang jika WhatsApp gagal terbuka.
**Risiko:** menyimpan data pribadi (nama, nomor, alamat) membawa kewajiban perlindungan data. Perlu kebijakan privasi yang tepat dan sebaiknya ditinjau ahli hukum sebelum rilis.

### F4 · Pelanggan dan operasional lanjutan (L–XL)
**Tujuan:** pengalaman pelanggan setara e-commerce besar tanpa mengambil alih pembayaran: akun, ulasan, ongkir, dan tim.
**Isi:** akun pelanggan dan riwayat (K3, K4), pesan ulang (C11), ulasan terverifikasi dan testimoni (B11, G9), ongkir dan resi (E3, E4, E6, opsional), notifikasi WhatsApp otomatis (E5, opsional), bundle (L6), pixel iklan dengan persetujuan cookie (G10), peran multi-admin (H19), laporan penjualan (H20).
**Selesai bila:** pelanggan langganan bisa melihat riwayat dan memesan ulang tanpa mengisi ulang data, dan tim lebih dari satu orang bisa bekerja dengan peran berbeda.
**Catatan:** akun pelanggan mengubah batasan di CLAUDE.md. Lihat bagian 11.

### F5 · Skala (terbuka)
Segmentasi dan loyalitas (K5, K6), broadcast (G11), blog dan SEO (G12), rekomendasi berbasis perilaku (A12), PWA (I7), multi-penjual (I8). Diprioritaskan berdasarkan data dari F2–F4.

### Ringkasan urutan
```
F0 ──▶ F1 (rilis, ganti v1) ──▶ F2 ──▶ F3 ──▶ F4 ──▶ F5
                │                          ▲
                └── skema F1 sudah memuat varian, banyak foto, dan status stok ──┘
```
Urutan F2 dan F3 bisa ditukar kalau pesanan tercatat lebih mendesak daripada marketing.

## 8. Persyaratan non-fungsional

| Area | Target |
|---|---|
| Performa | LCP < 2,0 dtk, CLS < 0,05, INP < 200 ms, JS awal < 150 KB gz |
| Aksesibilitas | WCAG 2.2 AA, navigasi keyboard, `prefers-reduced-motion`, target sentuh ≥ 44 px |
| SEO | Semua halaman publik di-render server, ISR dengan revalidate saat admin menyimpan |
| Keamanan | RLS di semua tabel, route admin dilindungi, validasi Zod di server, kunci layanan hanya di server |
| Ketersediaan | Katalog tetap tampil dari cache bila database bermasalah |
| Privasi | F1–F2: tidak menyimpan data pribadi pembeli. F3 dan seterusnya: simpan minimum yang dibutuhkan, ada persetujuan, bisa dihapus atas permintaan |
| Transaksi (F3+) | Pengiriman pesanan idempoten (tidak ganda saat tap dua kali), perubahan status tercatat di audit log, uang disimpan integer rupiah |
| Kualitas | `typecheck`, `lint`, `test` hijau. Playwright untuk alur utama, termasuk `reducedMotion` |

## 9. Metrik keberhasilan

| Fase | Metrik |
|---|---|
| F1 | Tap "Send to admin" per sesi (baseline dari v1), waktu admin menambah produk, Lighthouse mobile ≥ 90, kunjungan organik dari Google |
| F2 | Klik WhatsApp per kanal (IG, TikTok, bio), kampanye yang dibuat tanpa developer per bulan |
| F3 | Persentase pesanan yang tercatat, waktu dari kirim sampai konfirmasi stok, jumlah pertanyaan "status pesanan" yang masuk ke WhatsApp (harus turun) |
| F4 | Konversi dari kirim sampai bayar, persentase pembayaran online, pembeli yang kembali |

## 10. Risiko dan asumsi

| Risiko atau asumsi | Mitigasi |
|---|---|
| Foto lama di URL eksternal hilang saat migrasi | Script impor mengunduh ulang foto ke storage sendiri, laporan foto gagal |
| Free tier Supabase atau Vercel terlampaui | Pantau penggunaan, siapkan opsi R2 untuk foto |
| Biaya image optimization Vercel | `next/image` dengan ukuran terbatas dan AVIF/WebP, evaluasi loader Supabase |
| Admin kesulitan dengan UI baru | Uji bersama admin sebelum cutover, simpan v1 selama masa transisi |
| Cakupan melebar terlalu cepat | Satu fase satu hasil. Fase berikutnya hanya dimulai setelah kriteria selesai fase sebelumnya terpenuhi |
| Data pribadi pembeli mulai disimpan (F3) | Minimalkan data, kebijakan privasi, tinjauan hukum sebelum rilis |
| Pembeli tetap lebih nyaman di chat | WhatsApp tetap jadi jalur utama di semua fase, status pesanan melengkapinya |
| Layar belum didesain untuk F2–F4 | Rancang di canvas dan minta persetujuan sebelum dibangun |
| **Asumsi:** harga dan stok final selalu dikonfirmasi admin | Menjadi dasar alur status di bagian 5.2 |
| **Asumsi:** pengiriman awalnya diatur manual | Ongkir otomatis baru di F4 |

## 11. Keputusan scope

| Keputusan | Status |
|---|---|
| Payment gateway | **Diputuskan pemilik: tidak dibangun, tidak sekarang dan tidak nanti.** Pembayaran dikelola pemilik (transfer atau QRIS) dan dicatat manual di sistem |
| Akun pelanggan | Ditunda ke F4. `CLAUDE.md` saat ini menyebut "tidak ada akun pelanggan di v2", konsisten dengan v2 = F0–F3 |
| Pembagian versi | v2 = F0–F3. F4 dan F5 dianggap lanjutan dan hanya dimulai bila dibutuhkan |
| Ongkir otomatis, WhatsApp Business API | Opsional di F4, dinilai berdasarkan volume pesanan |

## 12. Bukan tujuan (v2, F0–F3)

- **Payment gateway: dibatalkan permanen.** Pembayaran dikelola pemilik secara manual.
- Ongkir otomatis, akun pelanggan, dan WhatsApp Business API (semuanya F4 dan opsional).
- Aplikasi mobile native.
- Multi-bahasa (UI Indonesia dengan label komersial berbahasa Inggris, lihat DESIGN.md).
- Marketplace multi-penjual (disiapkan di skema, tidak dibangun sampai F5).

## 13. Pertanyaan terbuka

Jawaban awal saya tulis sebagai usulan. Konfirmasi dari pemilik diperlukan sebelum fase terkait dibangun.

| # | Pertanyaan | Usulan | Dibutuhkan sebelum |
|---|---|---|---|
| 1 | Nama domain final, dan apakah `jastippremium.netlify.app` perlu redirect? | Redirect 301 ke domain baru | F1 cutover |
| 2 | Stok per ukuran berupa angka, atau cukup tersedia atau habis? | Tersedia atau habis di F1, angka di F3 | F1 skema |
| 3 | Metode bayar yang ditampilkan: transfer bank, QRIS statis, atau keduanya? | Keduanya, rekening dan QRIS diatur di Settings | F3 |
| 4 | Pengiriman: hanya serah terima di Alam Sutera, atau juga kirim ke alamat pembeli? | Keduanya, kurir diatur manual | F3 |
| 5 | Batas waktu bayar setelah stok dikonfirmasi? | 24 jam, bisa diatur admin | F3 |
| 6 | Siapa admin awal, dan perlu peran berbeda? | Dua peran dulu: owner dan editor | F1 |
| 7 | Analytics: Vercel Analytics saja, atau PostHog/GA juga? | Vercel Analytics di F1, event sendiri di F2 (lihat ANALYTICS.md) | F1 |
| 8 | Handle Instagram dan TikTok yang asli | Menunggu pemilik | F2 |
| 9 | Data pembeli yang dikumpulkan di F3: nama dan nomor saja, atau juga alamat? | Nama dan nomor WhatsApp, alamat hanya bila pengiriman | F3 |
| 10 | Apakah promo fee berlaku otomatis di ringkasan Titipan, atau hanya ditampilkan dan diterapkan admin saat konfirmasi? | Otomatis di ringkasan, final dikonfirmasi admin | F2 |
