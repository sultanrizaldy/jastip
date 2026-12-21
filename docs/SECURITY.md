# Keamanan dan Privasi

> Status: **Draft v0.1**.
> Dokumen terkait: [ARCHITECTURE](./ARCHITECTURE.md) · [DATA_MODEL](./DATA_MODEL.md) bagian 9 · [ORDERS](./ORDERS.md) · [ANALYTICS](./ANALYTICS.md) · [DEPLOYMENT](./DEPLOYMENT.md)

## 1. Prinsip
1. **Pertahanan berlapis.** Autentikasi, otorisasi di server action, lalu RLS. Tidak mengandalkan satu lapis.
2. **Hak akses minimum.** Setiap peran dan setiap kunci hanya boleh yang dibutuhkan.
3. **Jangan percaya klien.** Harga, peran, dan jumlah selalu dihitung dan diperiksa di server.
4. **Kumpulkan seminimal mungkin.** Data yang tidak ada tidak bisa bocor.
5. **Tidak ada rahasia di kode.** Rahasia hanya di variabel lingkungan server.
6. **Bisa diaudit.** Perubahan penting tercatat dan tidak bisa dihapus.

## 2. Aset yang dilindungi

| Aset | Sensitivitas | Pelindung utama |
|---|---|---|
| Akun admin | Tinggi | Magic link, daftar `admins`, sesi `httpOnly` |
| Rekening dan QRIS pemilik | Tinggi | `settings` kunci `private.*`, hanya peran berwenang, tidak masuk log |
| Bukti bayar | Tinggi | Bucket privat, URL bertanda tangan berumur pendek |
| Data pembeli (nama, nomor, alamat) | Sedang–tinggi | Tidak ada akses anon, RLS, retensi terbatas |
| Katalog dan harga | Rendah (publik) | Hanya admin yang menulis |
| Kunci service role | Kritis | Hanya server dan CI, tidak pernah ke klien |

## 3. Model ancaman

| Ancaman | Dampak | Kontrol |
|---|---|---|
| Pencurian sesi admin | Ubah katalog, lihat pesanan | Cookie `httpOnly`, `secure`, `sameSite=lax`. Masa sesi 7 hari. Keluar dari semua perangkat bisa dilakukan. Sesi dibatalkan bila admin dinonaktifkan |
| Penebakan email admin lewat magic link | Pembocoran siapa admin | Respons sama untuk email terdaftar atau tidak. Pembatasan laju. Hanya email di `admins` yang bisa masuk |
| Pesanan spam atau bot | Inbox penuh, waktu terbuang | Pembatasan laju per IP dan per nomor, honeypot, pemeriksaan waktu isi, batas jumlah barang |
| Manipulasi harga dari klien | Harga tidak sah | Harga dihitung ulang di server dari database. Data harga klien diabaikan |
| Pesanan ganda | Data kacau | `idempotency_key` unik |
| Menebak tautan status pesanan | Kebocoran data pembeli | `public_token` acak 22 karakter (≥ 128 bit), bukan nomor urut. Halaman `noindex` dan tanpa cache. Tidak menampilkan alamat penuh |
| Unggah berkas berbahaya | XSS, malware, biaya | Daftar tipe yang diizinkan (jpeg/png/webp), pengecekan tipe sebenarnya (magic bytes), batas ukuran, konversi ulang gambar di klien admin, nama berkas diganti UUID, bucket tidak menjalankan skrip |
| Injeksi SQL | Pembocoran dan perusakan data | Hanya kueri berparameter lewat klien Supabase. Tidak ada SQL dirangkai dari input. Fungsi `search_products` memakai parameter |
| XSS | Pencurian sesi admin | React meng-escape keluaran. Tidak ada `dangerouslySetInnerHTML` dari input pengguna. Teks marketing polos (tanpa HTML). Markdown halaman statis dirender dengan penyaring aman. CSP ketat |
| CSRF | Aksi tak sah atas nama admin | Server action Next.js (periksa asal), `sameSite=lax`, aksi tulis hanya POST |
| Pengalihan terbuka (open redirect) | Phishing | `/go/{kode}` hanya mengalihkan ke tujuan yang tersimpan (path dalam situs atau domain yang diizinkan). Tujuan bebas divalidasi |
| Kebocoran kunci service role | Kritis | Hanya di server. Tidak di `NEXT_PUBLIC_*`. Dipindai di CI. Dapat dirotasi (lihat 9) |
| RLS salah konfigurasi | Anon membaca data pesanan | Uji RLS otomatis di CI sebelum migrasi digabung. Anon tidak punya policy pada tabel pesanan |
| Penyalahgunaan endpoint event | Tabel penuh | Validasi skema, batas laju, ukuran payload ≤ 1 KB |
| Pengambilan data katalog massal (scraping) | Salinan katalog | Data memang publik. Batas laju di tingkat CDN. Bukan prioritas |
| Orang dalam / admin lalai | Perubahan yang tidak disengaja | Peran, konfirmasi aksi massal dengan pratinjau, undo, audit log |
| Pencurian perangkat admin | Akses ke admin | Sesi bisa dibatalkan. Disarankan kunci layar |
| Ketergantungan rentan | Eksploitasi pustaka | Dependabot, audit `pnpm`, versi dikunci |

## 4. Autentikasi admin

- Supabase Auth **magic link** (tanpa kata sandi). Kedaluwarsa tautan 15 menit, sekali pakai.
- Setelah login, server memeriksa `admins.user_id` dan `is_active`. Pengguna Supabase yang bukan admin tidak punya akses apa pun.
- Redirect URL magic link dibatasi ke domain situs (daftar putih di Supabase).
- Owner dapat menonaktifkan admin dan memaksa keluar.
- **MFA:** disarankan untuk `owner` (TOTP) bila tersedia di paket Supabase. Dinilai di F3 saat data pelanggan tersimpan.
- Pembeli **tidak punya akun** (F1–F3).

## 5. Otorisasi

- `requireRole(...)` di **setiap** server action dan route handler admin. Middleware hanya pintu depan.
- RLS menegakkan hal yang sama di database (lihat DATA_MODEL.md bagian 9). Server action memakai klien dengan konteks pengguna untuk operasi admin biasa agar RLS ikut berlaku. Service role hanya untuk operasi yang memang melewati RLS (membuat pesanan dari pembeli anon, mencatat event, impor).
- Setiap penggunaan service role ada di modul terpusat (`lib/supabase/admin.ts`) dan ditinjau di PR.

## 6. Perlindungan input

- **Zod** untuk semua input di server. Skema dibagi dengan form klien.
- Panjang maksimal pada setiap teks. Enum untuk nilai tetap.
- Normalisasi: nomor WhatsApp ke `62…`, spasi dirapikan, URL divalidasi `https`.
- Tautan tujuan di modul marketing: hanya path dalam situs, `https`, `wa.me`. Tidak `javascript:` atau `data:`.
- Unggahan gambar: lihat 3. Bukti bayar: jpeg/png/webp, ≤ 5 MB, maks 5 per pesanan.

## 7. Header dan transport

| Hal | Pengaturan |
|---|---|
| HTTPS | Wajib. HSTS `max-age=63072000; includeSubDomains; preload` |
| CSP | `default-src 'self'`, gambar dari domain situs dan Storage, font dari `self`, tanpa `unsafe-inline` untuk skrip (gunakan nonce), `frame-ancestors 'none'`, `form-action 'self'` |
| Header lain | `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` membatasi kamera, mikrofon, geolokasi (kamera hanya di `/admin` untuk unggah foto) |
| Cookie | `httpOnly`, `secure`, `sameSite=lax` |
| CORS | Tidak ada CORS terbuka. API hanya same-origin |

Catatan: unggah foto dari kamera memakai `<input type="file" capture>`, yang tidak membutuhkan izin kamera tambahan di `Permissions-Policy` untuk halaman admin.

## 8. Pembatasan laju

| Endpoint | Batas | Kunci |
|---|---|---|
| Magic link | 5 per jam | email dan hash IP |
| `createOrder` | 5 per jam | hash IP, dan 3 per jam per nomor WhatsApp |
| Unggah bukti bayar | 10 per jam | `public_token` |
| `/api/event` | 120 per menit | hash sesi |
| Kode promo | 10 percobaan per jam | hash IP |
| `/go/{kode}` | longgar | CDN |

Implementasi: penyimpanan atomik (mis. tabel kecil di Postgres atau Upstash Redis bila dipakai), bukan memori proses.

## 9. Privasi dan perlindungan data pribadi

Mulai F3 sistem menyimpan data pribadi pembeli. Indonesia memiliki UU Pelindungan Data Pribadi (UU PDP). **Dokumen ini bukan nasihat hukum**: kebijakan privasi sebaiknya ditinjau ahli hukum sebelum F3 dirilis.

| Aspek | Kebijakan |
|---|---|
| **Data yang dikumpulkan** | Nama, nomor WhatsApp, alamat (hanya bila pengiriman), isi pesanan, bukti bayar. Tidak ada data lain |
| **Dasar** | Persetujuan eksplisit di Titipan (kotak centang + tautan kebijakan), versi disimpan |
| **Pemasaran** | Persetujuan **terpisah** dan default mati |
| **Tujuan** | Memproses pesanan dan komunikasi pesanan. Tidak dijual atau dibagikan ke pihak ketiga |
| **Retensi** | Pesanan: selama dibutuhkan untuk catatan usaha. Bukti bayar dan alamat: 12 bulan setelah selesai. `events`: 13 bulan, anonim |
| **Hak pembeli** | Meminta salinan, perbaikan, atau penghapusan lewat WhatsApp atau halaman Kontak. Admin menjalankan "Anonimkan pelanggan" |
| **Minimisasi** | Log dan Sentry tidak memuat nama atau nomor. Event analitik tanpa data pribadi |
| **Keamanan** | Enkripsi saat transit dan saat disimpan (Supabase), RLS, akses terbatas |
| **Pihak ketiga** | Supabase (basis data), Vercel (hosting), Sentry (error, tanpa data pribadi). Tercantum di kebijakan |
| **Insiden** | Prosedur di bagian 11 |

Anak di bawah umur: situs tidak menargetkan pembeli di bawah 13 tahun. Pembeli remaja didorong memesan dengan sepengetahuan orang tua (ditulis di Syarat).

## 10. Rahasia dan kunci

| Rahasia | Tempat | Catatan |
|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | Variabel lingkungan server (Vercel) dan CI | Tidak pernah `NEXT_PUBLIC_*` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publik | Aman karena dibatasi RLS |
| Garam harian sesi analitik | Server, dibuat per hari | Tidak disimpan di kode |
| Kunci Sentry, token CI | Rahasia CI | |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Variabel lingkungan server, hanya bila `STORAGE_DRIVER=s3` | Tidak pernah di klien. Unggahan dari browser memakai URL bertanda tangan 10 menit |

- **Penyimpanan S3/R2:** bukti bayar hidup di bucket privat tanpa domain publik dan dibaca lewat URL bertanda tangan 5 menit. URL unggah menandatangani `Content-Type` tetapi tidak bisa membatasi ukuran file, jadi batas ukuran bergantung pada kompresi di perangkat admin; unggahan hanya untuk admin berperan `owner` atau `editor`. Bila bucket yang sama dipakai untuk publik dan privat, aplikasi menolak mulai.
- `.env*` ada di `.gitignore`. `.env.example` hanya berisi nama variabel.
- **Pemindaian rahasia** di CI (mis. gitleaks) dan push protection GitHub diaktifkan.
- **Rotasi:** kunci dirotasi bila ada dugaan bocor, dan terjadwal setiap 6 bulan. Prosedur rotasi ada di DEPLOYMENT.md.

## 11. Respons insiden

1. **Deteksi:** Sentry, laporan pembeli atau admin, pemeriksa uptime.
2. **Tahan:** cabut sesi admin terkait, rotasi kunci, nonaktifkan fitur bermasalah (bendera fitur), bila perlu mode pemeliharaan.
3. **Nilai:** apa yang terdampak (data, siapa), dari audit log dan log akses.
4. **Perbaiki:** tambal, uji, rilis.
5. **Beri tahu:** bila data pribadi terdampak, beri tahu pembeli terkait dan pihak berwenang sesuai ketentuan yang berlaku (konsultasikan ke ahli hukum).
6. **Belajar:** tulis catatan pascainsiden, perbarui kontrol dan uji.

## 12. Cadangan dan pemulihan

- Backup harian Supabase. **PITR** diaktifkan saat F3 (pesanan mulai disimpan).
- Foto di Storage: replikasi bawaan. Salinan berkala foto penting ke penyimpanan cadangan (mis. bucket terpisah) setiap bulan.
- **Latihan pemulihan** sebelum F3 rilis: pulihkan ke proyek staging dan verifikasi.
- Target: RPO ≤ 24 jam (F1–F2), ≤ 1 jam dengan PITR (F3). RTO ≤ 4 jam.

## 13. Praktik pengembangan aman

- Tinjauan kode di setiap PR. Perubahan RLS, migrasi, dan penggunaan service role butuh tinjauan khusus.
- Uji RLS otomatis di CI (lihat TESTING.md).
- Dependabot dan `pnpm audit` mingguan. Pembaruan keamanan prioritas.
- Tidak ada `eval`, tidak ada HTML dari input pengguna, tidak ada `select *` ke klien.
- Pesan error ke pengguna tidak membocorkan detail internal.

## 14. Daftar periksa sebelum rilis

**F1:**
- [ ] Semua tabel RLS aktif dan teruji. Anon tidak bisa menulis dan tidak bisa membaca `products` langsung
- [ ] Hanya email di `admins` yang bisa masuk admin
- [ ] Service role tidak ada di bundel klien (periksa hasil build)
- [ ] Header keamanan dan CSP aktif
- [ ] Unggahan dibatasi tipe dan ukuran
- [ ] `.env` tidak ada di repo, pemindaian rahasia aktif

**F3 (tambahan):**
- [ ] Anon tidak punya akses ke tabel pesanan dan bucket bukti bayar
- [ ] Harga dihitung ulang di server (uji dengan payload dimanipulasi)
- [ ] Pembatasan laju dan honeypot bekerja
- [ ] `public_token` acak dan halaman status `noindex`
- [ ] Kebijakan privasi, persetujuan, dan penghapusan data siap
- [ ] PITR aktif dan pemulihan pernah diuji
- [ ] Tinjauan hukum kebijakan privasi
