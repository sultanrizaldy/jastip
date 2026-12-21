# Deployment dan Operasional

> Status: **Draft v0.1**.
> Dokumen terkait: [ARCHITECTURE](./ARCHITECTURE.md) · [SECURITY](./SECURITY.md) · [TESTING](./TESTING.md) · [MIGRATION](./MIGRATION.md) · [DATA_MODEL](./DATA_MODEL.md)

## 1. Lingkungan

| Lingkungan | Fungsi | Hosting | Database |
|---|---|---|---|
| **Lokal** | Pengembangan | `pnpm dev` | Supabase lokal (Docker) lewat `supabase start`, atau proyek staging |
| **Preview** | Satu per PR, untuk ditinjau pemilik | Vercel preview | Proyek **staging** |
| **Staging** | Uji impor, uji migrasi, uji pemulihan | Vercel (cabang/preview tetap) | Proyek Supabase staging |
| **Produksi** | Situs nyata | Vercel production dari `main` | Proyek Supabase produksi |

Aturan:
- **Data produksi tidak pernah dipakai di lokal atau preview.** Data uji berasal dari `seed.sql` dan hasil impor ke staging.
- Preview memakai kunci staging. Kunci produksi hanya ada di lingkungan Production Vercel.

## 2. Variabel lingkungan

| Variabel | Publik? | Tempat | Keterangan |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ya | semua | URL proyek Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ya | semua | Kunci anon, aman karena RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | **tidak** | server dan CI saja | **Tidak pernah** `NEXT_PUBLIC_*`. Dipakai oleh `lib/supabase/admin.ts`, skrip impor, dan job terjadwal |
| `NEXT_PUBLIC_SITE_URL` | ya | semua | Domain kanonik, tanpa garis miring akhir |
| `NEXT_PUBLIC_WA_NUMBER` | ya | semua | `6285121804117` (bisa dioverride lewat `settings` di F2) |
| `SENTRY_DSN`, `SENTRY_AUTH_TOKEN` | DSN ya, token tidak | Vercel, CI | Pelaporan error dan sourcemap |
| `CRON_SECRET` | tidak | Vercel | Mengamankan endpoint cron |
| `ANALYTICS_SALT_SEED` | tidak | Vercel | Benih garam harian sesi analitik |
| `STORAGE_DRIVER` | tidak | server dan skrip impor | `supabase` (bawaan) atau `s3`. Lihat bagian 3.4 |
| `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_BUCKET`, `S3_PRIVATE_BUCKET` | tidak | server dan skrip impor | Hanya dengan `STORAGE_DRIVER=s3`. Kunci tidak pernah di klien atau `NEXT_PUBLIC_*` |
| `NEXT_PUBLIC_STORAGE_BASE_URL` | ya | semua | Domain publik bucket publik (mis. domain kustom R2). Kosong berarti URL publik Supabase |

`.env.example` memuat semua nama tanpa nilai. `.env.local` tidak pernah di-commit.

## 3. Menyiapkan dari nol

### 3.1 Supabase
1. Buat dua proyek: `jastip-staging` dan `jastip-prod` (wilayah terdekat dengan pembeli, mis. Singapura).
2. Aktifkan ekstensi: `pg_trgm`, `unaccent`, `pg_cron`, `pgcrypto`.
3. Auth: aktifkan Email (magic link), nonaktifkan pendaftaran publik, isi daftar URL redirect yang diizinkan.
4. Hubungkan CLI: `supabase link --project-ref <ref>`.
5. Terapkan migrasi: `supabase db push`.
6. Buat bucket: `product-images` dan `marketing-assets` (publik), `payment-proofs` dan `exports` (privat), dengan policy dari DATA_MODEL.md bagian 10.
7. Tambahkan admin pertama: buat pengguna lewat undangan lalu isi `admins` dengan peran `owner`.

### 3.4 Penyimpanan S3/R2 (opsional)

Bawaannya Supabase Storage dan tidak perlu apa pun di sini. Pindah ke Cloudflare R2 atau S3 hanya bila biaya transfer gambar mulai terasa. Database hanya menyimpan path, jadi skema tidak berubah.

1. Buat **dua bucket**: satu publik untuk `product-images/` dan `marketing-assets/`, satu **privat** untuk bukti bayar. Bucket privat tidak boleh diberi domain publik, dan kode menolak konfigurasi yang memakai bucket yang sama untuk keduanya.
2. Pasang domain kustom hanya pada bucket publik; isi `NEXT_PUBLIC_STORAGE_BASE_URL` dengan domain itu.
3. Buat kunci API khusus kedua bucket (baca, tulis, hapus). Simpan di variabel server Vercel, bukan di repo.
4. Atur CORS bucket publik: izinkan `PUT` dari asal situs, dengan header `Content-Type`. Foto produk diunggah dari browser admin lewat URL bertanda tangan yang berlaku 10 menit.
5. Isi `STORAGE_DRIVER=s3` dan semua `S3_*`, lalu deploy ulang. Hosting gambar baru masuk otomatis ke `remotePatterns` dan CSP lewat `NEXT_PUBLIC_STORAGE_BASE_URL` dan `S3_ENDPOINT`.
6. **Pindahkan file lama** sebelum beralih: salin isi bucket Supabase `product-images`, `marketing-assets`, dan `payment-proofs` ke bucket baru dengan struktur path yang sama. Bukti bayar memakai path tanpa awalan; dua bucket publik diberi awalan nama bucket logis di dalam bucket publik S3. Skrip pindah data belum ada.
7. Uji: unggah satu foto produk dari admin, buka produknya, unggah satu bukti bayar dari halaman pesanan uji, lalu buka bukti itu dari admin.

### 3.2 Vercel
1. Impor repositori `sultanrizaldy/jastip`.
2. Framework: Next.js. Package manager: pnpm. Node: versi LTS aktif yang dipakai di `.nvmrc`.
3. Isi variabel lingkungan per lingkungan (bagian 2).
4. Domain: tambahkan domain utama, aktifkan HTTPS dan redirect `www`.
5. Cron: daftarkan di `vercel.json` (bagian 6).

### 3.3 GitHub
1. Aktifkan perlindungan cabang `main`: wajib PR, CI hijau, tanpa push langsung.
2. Aktifkan Dependabot, secret scanning, dan push protection.
3. Rahasia CI: kunci Supabase staging, token Sentry, token Lighthouse bila perlu.

## 4. Alur kerja cabang dan rilis

```
claude/<topik>  ──PR──▶  main  ──otomatis──▶  Produksi
        │
        └─ preview per PR (kunci staging)
```

- Cabang kerja `claude/<topik>`. Commit kecil, pesan imperatif dalam bahasa Inggris.
- PR dibuka atas permintaan. **Pemilik yang merge.**
- Merge ke `main` memicu deploy produksi otomatis bila CI hijau.
- Tidak ada cabang `develop`. Perubahan besar disembunyikan di balik bendera fitur.
- **Bendera fitur:** variabel lingkungan atau baris `settings` (`feature.*`) untuk fitur setengah jadi (mis. `feature.orders`).

### Rilis dengan perubahan skema
1. PR memuat migrasi baru dan pembaruan DATA_MODEL.md.
2. Migrasi diuji di staging (`supabase db push` ke staging) dan di CI pada basis data lokal.
3. **Migrasi harus kompatibel mundur:** tambah kolom/tabel dulu, kode baru dibuat, baru hapus yang lama di rilis berikutnya (pola expand → migrate → contract).
4. Setelah merge, jalankan `supabase db push` ke produksi **sebelum** atau bersamaan dengan deploy kode yang membutuhkannya. Urutan dicatat di deskripsi PR.
5. Setelah deploy, `pnpm db:types` dijalankan bila skema berubah dan hasilnya di-commit.

## 5. CI/CD

Lihat TESTING.md bagian 9 untuk urutan lengkap. Ringkasnya:

| Pemicu | Yang berjalan |
|---|---|
| PR | typecheck, lint, test, uji basis data (RLS), build, e2e, Lighthouse CI, pemindaian rahasia |
| Merge ke `main` | Semua di atas, lalu deploy produksi, unggah sourcemap ke Sentry |
| Mingguan | `pnpm audit`, Dependabot, pemeriksaan tautan rusak (opsional) |

## 6. Pekerjaan terjadwal

| Pekerjaan | Jadwal | Mekanisme | Fase |
|---|---|---|---|
| Rekap `events` ke `daily_stats` | harian 02:00 WIB | `pg_cron` | F2 |
| Hapus `events` > 13 bulan | mingguan | `pg_cron` | F2 |
| Revalidasi konten berjadwal (modul yang mulai/berakhir) | tiap 5 menit | Vercel Cron memanggil `/api/cron/revalidate` dengan `CRON_SECRET` | F2 |
| Hapus pesanan draf kedaluwarsa, tandai pesanan menunggu bayar lewat batas | tiap jam | `pg_cron` | F3 |
| Retensi: anonimkan alamat dan hapus bukti bayar > 12 bulan | harian | `pg_cron` + fungsi | F3 |
| Cadangan foto bulanan | bulanan | skrip terjadwal | F3 |

Endpoint cron menolak permintaan tanpa `Authorization: Bearer ${CRON_SECRET}`.

## 7. Domain dan DNS

- Domain utama menuju Vercel. `www` dialihkan ke domain utama.
- Email: bila nanti memakai email pengirim sendiri untuk magic link, siapkan SPF, DKIM, dan DMARC.
- **Cutover dari v1:** rencana langkah demi langkah ada di MIGRATION.md. Ringkas: impor produksi, uji, arahkan domain, simpan v1 sekitar 2 minggu, redirect 301 dari URL lama.

## 8. Pemantauan

| Hal | Alat | Peringatan |
|---|---|---|
| Error aplikasi | Sentry | Error baru atau lonjakan, ke email owner |
| Uptime | Pemeriksa uptime eksternal pada `/` dan `/api/health` | Mati > 2 menit |
| Web Vitals | Vercel Speed Insights | LCP > 2,5 dtk atau CLS > 0,1 selama 24 jam |
| Basis data | Dasbor Supabase | CPU, koneksi, ukuran, kuota Storage |
| Kuota | Vercel dan Supabase | 80% batas paket |
| Cron | Log Vercel dan `pg_cron` | Job gagal |

`/api/health` memeriksa koneksi basis data dan mengembalikan 200 tanpa data sensitif.

## 9. Cadangan dan pemulihan

Ringkasan, detail di SECURITY.md bagian 12:
- Backup harian Supabase. PITR diaktifkan saat F3.
- Foto: replikasi bawaan dan salinan bulanan.
- **Latihan pemulihan** di staging sebelum F3 rilis dan setiap 6 bulan sesudahnya.

### Pemulihan darurat (urutan)
1. Tentukan lingkup (data salah, basis data rusak, deploy buruk).
2. **Deploy buruk:** Vercel → Promote deployment sebelumnya (rollback instan).
3. **Migrasi buruk:** migrasi korektif ke depan. Rollback database jarang aman. Bila perlu, pulihkan dari backup/PITR ke proyek baru dan alihkan.
4. **Data terhapus:** pulihkan tabel dari backup ke staging, salin baris yang hilang.
5. Catat insiden dan perbaiki penyebabnya (SECURITY.md bagian 11).

## 10. Rotasi kunci

| Kunci | Kapan | Langkah |
|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | Dugaan bocor, atau tiap 6 bulan | Buat kunci baru di Supabase → perbarui Vercel dan CI → deploy ulang → cabut kunci lama |
| Token Sentry/CI | Tiap 6 bulan | Buat baru, ganti, cabut lama |
| `CRON_SECRET` | Dugaan bocor | Ganti di Vercel dan konfigurasi cron, deploy ulang |
| Sesi admin | Admin dinonaktifkan atau perangkat hilang | Cabut sesi lewat tombol "Keluar dari semua perangkat" |

## 11. Daftar periksa rilis

**Setiap rilis:**
- [ ] CI hijau, preview ditinjau pemilik (desain sesuai yang disetujui)
- [ ] Migrasi (bila ada) diuji di staging dan kompatibel mundur
- [ ] Dokumen terkait diperbarui
- [ ] Variabel lingkungan baru ditambahkan di semua lingkungan

**Rilis F1 (cutover):**
- [ ] Impor produksi selesai, laporan ditinjau, produk penting dicek manual
- [ ] Uji manual in-app browser IG/TikTok (TESTING.md bagian 11)
- [ ] Redirect 301 dari URL lama aktif, sitemap dikirim
- [ ] Pemeriksa uptime dan Sentry aktif
- [ ] Rencana rollback (DNS ke v1) siap

**Rilis F3:**
- [ ] Daftar periksa F3 di SECURITY.md bagian 14
- [ ] PITR aktif dan pemulihan pernah diuji
- [ ] Kebijakan privasi ditinjau
