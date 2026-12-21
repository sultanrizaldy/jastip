# Strategi Pengujian

> Status: **Draft v0.1**.
> Dokumen terkait: [ARCHITECTURE](./ARCHITECTURE.md) bagian 12–13 · [SECURITY](./SECURITY.md) · [DESIGN](./DESIGN.md) bagian 6 dan 8 · [DEPLOYMENT](./DEPLOYMENT.md)

## 1. Tujuan
Rilis percaya diri tanpa pengujian manual yang berlebihan. Fokus pada hal yang paling mahal bila rusak: **harga, pesanan, izin akses, dan alur pembeli utama**.

## 2. Piramida

| Lapis | Alat | Isi | Kecepatan |
|---|---|---|---|
| Statis | TypeScript strict, ESLint | Tipe, gaya, aksesibilitas dasar (`jsx-a11y`) | Detik |
| Unit | Vitest | Logika murni: harga, hemat, promo, format, pembentuk pesan WhatsApp, skema Zod, UTM | Detik |
| Basis data | pgTAP atau skrip SQL | RLS, trigger, constraint, fungsi (transisi status, `claim_promo_code`) | Puluhan detik |
| Komponen | Vitest + Testing Library | Komponen dengan logika (filter, Titipan, galeri) | Detik |
| E2E | Playwright | Alur pembeli dan admin di browser nyata | Menit |
| Aksesibilitas | axe di Playwright | Pelanggaran kritis di halaman utama | Menit |
| Performa | Lighthouse CI | Skor dan anggaran | Menit |
| Visual | Playwright screenshot (dipilih) | Komponen khas brand (ring, stiker, polaroid) | Menit |

## 3. Yang wajib diuji (prioritas)

### 3.1 Logika harga (unit) — paling kritis
- Harga efektif: tanpa promo, harga promo dalam jadwal, di luar jadwal, di batas waktu.
- Promosi potongan: prioritas, `stackable`, cakupan (merek, kategori, koleksi, produk), tidak di bawah 0.
- Promo fee: tepat di ambang belanja minimum, di bawah, di atas.
- Hemat: `save_pct` dibulatkan benar (Campus 00s: 610.000 vs 1.800.000 = 66%), null bila tanpa harga e-commerce atau harga e-commerce ≤ harga jual.
- Kode promo (F3): batas pakai, jadwal, syarat minimum.
- Uang selalu integer. Tidak ada pembulatan desimal.
- Hasil `lib/pricing.ts` dan `lib/orders/estimate.ts` memakai harga yang sama (tidak ada duplikasi aturan di SQL).

### 3.2 RLS dan izin (basis data)
Untuk setiap tabel dan peran (anon, editor, cashier, owner): uji bahwa yang seharusnya boleh berhasil dan yang tidak boleh **gagal**.
- Anon tidak bisa membaca `products`, `orders`, `customers`, `payments`, `audit_log`.
- Anon hanya membaca `v_products_public` dan konten marketing yang aktif dalam jadwal.
- Anon tidak bisa menulis apa pun kecuali lewat server.
- Editor tidak bisa menulis `payments` dan pengaturan pembayaran. Cashier tidak bisa mengubah produk.
- Admin nonaktif tidak punya akses.
- Bucket `payment-proofs` tidak terbaca anon.

**Implementasi (F1):** skrip SQL polos, bukan pgTAP. `supabase/tests/run.sh` membuat database sementara, menerapkan `bootstrap.sql` (peniru objek Supabase: peran, `auth.users`, `auth.uid()`, `storage`), semua migrasi, `seed.sql`, lalu menjalankan `supabase/tests/*.test.sql` dengan pembantu di `helpers.sql`. Tiap berkas berjalan dalam satu transaksi yang di-rollback. Jalankan lokal dengan Postgres 15+ (`PGHOST`, `PGPORT`, `PGUSER`), di CI lewat job `db`.

### 3.3 Pesanan (F3)
- Transisi status sah diterima dan yang tidak sah **ditolak** (trigger).
- `createOrder`: harga dari klien diabaikan, idempotensi, batas laju, honeypot.
- Hitung ulang `payment_state` dari `payments`.
- Snapshot `order_items` tidak berubah walau produk diubah.
- Satu batch `open`.

### 3.4 Pembentuk pesan WhatsApp (unit)
- Format sesuai ORDERS.md, jumlah, subtotal, pemotongan untuk pesan terlalu panjang, pengodean URL (karakter khusus, emoji, baris baru).
- Baris `Source:` hanya bila ada UTM dan tidak dimatikan.

### 3.5 Skema Zod (unit)
Batas panjang, enum, normalisasi nomor WhatsApp (`0851…`, `+62851…`, `62851…` menjadi `62851…`), tautan tujuan (tolak `javascript:`).

### 3.6 Konten berjadwal
Fungsi "apakah modul tayang pada waktu T" diuji di batas `starts_at` dan `ends_at`, zona waktu WIB.

### 3.7 Impor
- Pemetaan kolom, status kosong menjadi `draft`, ID ganda, nama berawalan merek, harga janggal.
- Idempoten: dua kali impor tidak menggandakan.
- Tidak menimpa suntingan admin.
- Dry run tidak menulis.

## 4. Alur E2E (Playwright)

Dijalankan di Chromium. Tiga ukuran: mobile 375, tablet 768, desktop 1440. Semua alur utama juga dijalankan dengan `reducedMotion: "reduce"`.

### Pembeli (F1)
| # | Alur |
|---|---|
| 1 | Beranda tampil, hero, highlight, rak produk |
| 2 | Katalog: filter merek dan harga, sort, filter tersimpan di URL (muat ulang tetap sama) |
| 3 | Pencarian menemukan produk (termasuk salah ketik ringan) |
| 4 | Produk: galeri, rincian harga, isi catatan ukuran |
| 5 | Tambah ke Titipan → drawer → ubah jumlah → hapus |
| 6 | **Kirim ke WhatsApp ≤ 3 tap dari halaman produk**: tautan `wa.me` berisi pesan benar |
| 7 | Favorit: simpan, muat ulang, tetap ada, kirim favorit |
| 8 | Halaman 404, produk habis, pencarian kosong |
| 9 | SEO: `title`, `canonical`, JSON-LD, OG ada di halaman produk |

### Admin (F1)
| # | Alur |
|---|---|
| 1 | Login magic link (dengan Inbucket lokal). Email bukan admin ditolak |
| 2 | Tambah cepat: unggah foto, isi, simpan draf, terbitkan, tampil di publik < 1 menit |
| 3 | Editor produk: ubah harga, ukuran, status, tandai ring |
| 4 | Aksi massal dengan pratinjau dan undo |
| 5 | Impor CSV dry run lalu terapkan |
| 6 | Konflik edit: dua sesi mengubah produk yang sama |

### F2
Buat announcement, hero, banner, highlight, `/bio`, link kampanye (jadwal mulai di masa depan tidak tampil, setelah mulai tampil). `/go/{kode}` mengalihkan dan mencatat event. Event masuk ke dashboard. Kartu share terbentuk (status 200, tipe gambar benar, ukuran sesuai).

### F3
Kirim pesanan → status → konfirmasi stok → bayar (unggah bukti) → verifikasi → siap → selesai. Alur batal. Pembeli mengakses halaman status dengan token benar dan **ditolak** dengan token salah.

## 5. Aksesibilitas
- axe-core di Playwright pada: beranda, katalog, produk, Titipan, `/bio`, admin (daftar produk, editor).
- Pelanggaran **critical** dan **serious** menggagalkan CI.
- Uji manual berkala: navigasi keyboard penuh, pembaca layar (VoiceOver iOS, TalkBack Android) di alur beli utama, zoom 200%.
- Kontras token diperiksa otomatis dari daftar warna (rasio tabel DESIGN.md 2.2).
- Target sentuh ≥ 44 px diperiksa di uji komponen untuk tombol dan ikon.

## 6. Performa
- **Lighthouse CI** di PR (mobile, throttling 4G; `lighthouserc.json`): Accessibility, SEO, Best Practices ≥ 90 menggagalkan job, Performance ≥ 90 berupa peringatan. Terukur lokal pada data contoh (1 kali jalan): beranda 92/96/96/100, katalog 86/100/93/100, produk 92/100/96/100 (Performance/A11y/Best Practices/SEO). Katalog LCP 3,9 dtk; angka sebenarnya baru bisa diukur dengan foto produksi di Supabase Storage. `/bio` menyusul di F2.
- **Anggaran bundel:** target JS awal < 150 KB gz (`pnpm build && pnpm check:bundle`, skrip `noModule` tidak dihitung). Per F1 terukur **156 KB**, per F2 ±160 KB di beranda: lantai kerangka (React DOM 70 + klien Next 52 + runtime 4) sudah ±126 KB, sisanya `next/image`, `next/link`, zustand, dan kode aplikasi. CI memberi peringatan di atas 150 KB dan **gagal di atas batas 165 KB** (dinaikkan dari 160 KB di F2 untuk header Tersimpan, pintasan pencarian, dan filter ukuran; sisanya sudah dimuat malas) sebagai pagar regresi sementara; menurunkannya ke 150 KB atau menaikkan targetnya adalah keputusan pemilik.
- **Cara menghemat yang sudah dipakai:** drawer Titipan dan menu mobile (Radix Dialog) dimuat saat pertama dibuka; Vercel Analytics dan Speed Insights dimuat setelah browser idle.
- **Web Vitals** produksi dipantau (Vercel Speed Insights). Peringatan bila LCP > 2,5 dtk atau CLS > 0,1 selama 24 jam.
- Uji beban ringan sebelum F3 (pesanan): 50 pembeli bersamaan membuka katalog dan 10 mengirim pesanan.

## 7. Uji visual
Tangkapan layar komponen khas brand sebagai regresi, bukan seluruh halaman: ring, polaroid, stiker, tombol, kartu produk, banner, kartu share. Dibandingkan dengan acuan yang disetujui pemilik. Perubahan visual disengaja memerlukan pembaruan acuan di PR dan persetujuan desain.

## 8. Data uji
- `supabase/seed.sql` dengan data contoh (hanya lokal dan preview).
- Pabrik data kecil (`tests/factories`) untuk produk, pesanan, promosi.
- Foto uji kecil. Tidak memakai data pembeli nyata.
- Waktu dikendalikan (jam palsu) untuk uji jadwal dan hitung mundur.

## 9. CI

Urutan di GitHub Actions pada setiap PR:

1. Pasang dependensi (cache pnpm).
2. `pnpm typecheck`, `pnpm lint`.
3. `pnpm test` (Vitest).
4. Basis data lokal Supabase: migrasi, uji RLS dan trigger.
5. `pnpm build` + pemeriksaan ukuran bundel + pemindaian rahasia di hasil build.
6. `pnpm e2e` (Playwright, `--trace off` kecuali gagal, `reducedMotion` di sebagian).
7. Lighthouse CI terhadap preview.
8. Laporan ke PR.

Gabungkan ke `main` hanya bila semua hijau. `main` otomatis terdeploy ke produksi.

## 10. Definisi selesai (per fitur)
- `typecheck`, `lint`, `test` lulus.
- Uji unit untuk logika baru, uji RLS untuk tabel atau policy baru, uji e2e untuk alur baru.
- Diuji di mobile 375 px dan desktop.
- Tidak ada regresi Lighthouse mobile di bawah 90.
- Dokumen terkait diperbarui bila perilaku atau skema berubah.
- Desain sesuai yang disetujui pemilik.

## 11. Yang tidak diuji otomatis
- Tampilan di browser lama sekali. Target: dua versi terakhir Chrome, Safari, Firefox, Edge, dan Chrome Android serta Safari iOS.
- In-app browser Instagram dan TikTok. Diuji manual di perangkat sungguhan sebelum rilis F1 dan F2 (daftar di bawah).

### Uji manual sebelum rilis
- [ ] Buka `/bio` dari Instagram (Story, bio) dan TikTok (bio) di Android dan iPhone
- [ ] Tombol WhatsApp membuka aplikasi dengan pesan terisi dari in-app browser
- [ ] Layar "WhatsApp tidak terbuka?" bekerja bila gagal
- [ ] Pratinjau tautan di WhatsApp, Instagram DM, dan TikTok menampilkan kartu OG
- [ ] Unggah foto dari kamera di admin (Android dan iPhone)
- [ ] Tambah cepat satu produk dari HP dengan sinyal lemah
