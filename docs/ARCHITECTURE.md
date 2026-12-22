# Arsitektur

> Status: **Draft v0.2**.
> Dokumen terkait: [PRD](./PRD.md) · [DATA_MODEL](./DATA_MODEL.md) · [ADMIN](./ADMIN.md) · [ORDERS](./ORDERS.md) · [MARKETING](./MARKETING.md) · [SECURITY](./SECURITY.md) · [TESTING](./TESTING.md) · [DEPLOYMENT](./DEPLOYMENT.md)

## 1. Prinsip

1. **Server dulu.** Server Component secara default. `"use client"` hanya untuk interaksi: filter sheet, galeri, Titipan, favorit, hitung mundur, animasi dipicu-terlihat.
2. **Baca lewat `queries`, tulis lewat `actions`.** Komponen tidak memanggil Supabase langsung.
3. **Satu sumber kebenaran untuk validasi.** Skema Zod di `src/lib/schemas` dipakai di form dan server action.
4. **Publik cepat, admin aman.** Halaman publik di-cache dan statis sebisa mungkin. Admin dinamis dan di balik autentikasi.
5. **Tidak ada pihak ketiga di jalur kritis.** Tanpa pelacak dan pustaka animasi berat. JS awal < 150 KB gz.
6. **Tahan gangguan.** Katalog tetap tampil dari cache bila database bermasalah. Pesanan tidak pernah hilang karena WhatsApp gagal terbuka.
7. **Bangun per fase.** Struktur sudah menyiapkan fase berikutnya, tetapi kode dan tabel baru dibuat pada fasenya.

## 2. Stack

| Lapisan | Pilihan | Alasan |
|---|---|---|
| Framework | Next.js (App Router), TypeScript strict | RSC, ISR, metadata API, route handler, `next/og` |
| Styling | Tailwind CSS v4 + CSS variables dari token | Token terpusat di `@theme` (lihat DESIGN.md) |
| Komponen | Radix UI primitives, gaya shadcn/ui, dimiliki di repo | Aksesibel, mudah dikustom |
| Animasi | CSS dulu. Tanpa GSAP atau Framer Motion | Menjaga JS awal kecil |
| Database | Supabase Postgres | Relasional, RLS, FTS, trigram |
| Search | Postgres FTS (`tsvector`) + `pg_trgm` | Cukup untuk ribuan produk, tanpa layanan tambahan |
| Auth | Supabase Auth (magic link), hanya admin | Tanpa kata sandi |
| Storage | Supabase Storage (di balik lapisan `lib/storage`, E3.15) | Satu platform dengan DB. R2/S3 sudah tersedia sebagai driver kedua (E3.16, `STORAGE_DRIVER=s3`) tanpa mengubah pemanggil |
| Gambar | `next/image`, AVIF/WebP, blur placeholder | LCP dan bandwidth |
| Kartu share | `next/og` (Satori) di route handler | Gambar dinamis tanpa layanan tambahan |
| State klien | Zustand + `persist` (Titipan, favorit) | Ringan, tersimpan di `localStorage` |
| Form | React Hook Form + Zod | Validasi dipakai bersama di server |
| Tabel admin | TanStack Table | Pengurutan, pemilihan baris, aksi massal |
| Uji | Vitest (unit), Playwright (e2e, a11y, reduced motion) | |
| Hosting | Vercel | ISR dan image optimization native |
| Job terjadwal | Supabase `pg_cron` (job database) + Vercel Cron (job aplikasi) | Lihat bagian 9 |
| Pemantauan | Sentry (error), Vercel Analytics (performa) | Lihat bagian 11 |
| Paket | pnpm | |
| CI | GitHub Actions: typecheck, lint, test, build, e2e | |

Dependensi besar baru memerlukan alasan tertulis di PR. Pantau ukuran bundel di CI.

## 3. Topologi

```
                        ┌────────────────────── Vercel ──────────────────────┐
 Pembeli (HP) ─────────▶│  Next.js                                            │
 IG / TikTok / WA       │   ├─ RSC + ISR (halaman publik, di-cache edge)      │
                        │   ├─ Route handlers (/api/og, /api/event, /go)      │
                        │   ├─ Server actions (pesanan, admin)                │
 Admin (HP/desktop) ───▶│   └─ Middleware (auth admin)                        │
                        └──────────────┬──────────────────────┬───────────────┘
                                       │ anon key (RLS)        │ service role (server saja)
                                       ▼                       ▼
                        ┌─────────────────── Supabase ──────────────────────┐
                        │ Postgres (RLS, FTS, pg_cron) · Auth · Storage      │
                        └────────────────────────────────────────────────────┘
                                       │
                                       ▼ (tautan wa.me, dibuka pembeli)
                                   WhatsApp
```

- **Klien publik** memakai anon key dan RLS. Hanya membaca view publik.
- **Server** memakai service role untuk hal yang tidak boleh disentuh anon: membuat pesanan, mencatat event, menulis bukti bayar. Selalu setelah validasi Zod, pembatasan laju, dan pemeriksaan otorisasi.
- **WhatsApp** hanya tautan `wa.me` yang dibuka di perangkat pembeli. Tidak ada integrasi API di F1–F3.

## 4. Peta rute

### 4.1 Publik
| Rute | Mode | Isi | Fase |
|---|---|---|---|
| `/` | ISR, `revalidate: 60` | Beranda. Modul marketing berjadwal | F1 |
| `/katalog` | Server render, `searchParams` | Katalog, filter, sort, paginasi kursor | F1 |
| `/katalog/[kategori]` | Server render | Katalog satu kategori | F1 |
| `/produk/[slug]` | ISR, `revalidate: 300` + tag | Halaman produk | F1 |
| `/cari` | Server render | Hasil pencarian | F1 |
| `/favorit` | Klien (data dari `localStorage`, produk diambil dari server) | Favorit | F1 |
| `/titipan` | Klien | Titipan layar penuh (di mobile juga sebagai sheet) | F1 |
| `/bio` | ISR, `revalidate: 60` | Halaman link di bio | F2 |
| `/go/[kode]` | Route handler, redirect 302 | Link kampanye pendek + UTM | F2 |
| `/brand/[slug]` | ISR | Halaman brand | F2 |
| `/koleksi/[slug]` | ISR, `revalidate: 60` | Landing kampanye atau koleksi | F2 |
| `/cara-kerja`, `/faq`, `/tentang`, `/kontak` | ISR | Halaman statis dari `static_pages` dan `faqs` | F2 |
| `/pesanan/[token]` | Dinamis, tanpa cache | Status pesanan pembeli | F3 |
| `/privasi`, `/syarat` | ISR | Kebijakan | F3 |
| `/api/og/product/[slug]` | Route handler, cache panjang | Kartu share: `?format=story|feed|og` | F1 (og), F2 (story, feed) |
| `/api/event` | Route handler POST | Mencatat event anonim | F2 |
| `/sitemap.xml`, `/robots.txt` | Route handler | SEO | F1 |

### 4.2 Admin (`/admin`, dinamis, di balik middleware)
| Rute | Isi | Fase |
|---|---|---|
| `/admin/login` | Magic link | F1 |
| `/admin` | Dashboard | F1 dasar, F2 penuh |
| `/admin/produk`, `/admin/produk/baru`, `/admin/produk/[id]` | Daftar, tambah cepat, editor | F1 |
| `/admin/produk/impor` | Impor Sheet dan CSV | F1 |
| `/admin/brand`, `/admin/kategori`, `/admin/tag` | Taksonomi | F1 |
| `/admin/koleksi` | Koleksi | F2 |
| `/admin/marketing/*` | `announcement`, `hero`, `banner`, `highlight`, `bio`, `link` | F2 |
| `/admin/promosi` | Promosi dan harga | F2 |
| `/admin/konten/*` | FAQ, halaman statis | F2 |
| `/admin/pengaturan` | Toko, sosial, WhatsApp, template pesan | F1 dasar, F2 penuh |
| `/admin/pesanan`, `/admin/pesanan/[id]` | Inbox dan detail | F3 |
| `/admin/batch` | Batch | F2 (basic), F3 (penuh) |
| `/admin/pelanggan` | Pelanggan | F3 |
| `/admin/tim` | Pengguna dan peran | F4 |
| `/admin/audit` | Audit log | F3 |

Detail layar admin ada di [ADMIN.md](./ADMIN.md).

## 5. Struktur folder

```
src/
  app/
    (public)/                 beranda, katalog, produk, cari, bio, koleksi, statis, pesanan
    admin/                    layout admin + semua layar admin
    api/
      og/product/[slug]/      kartu share
      event/                  pencatatan event
    go/[kode]/                redirect link kampanye
    sitemap.ts, robots.ts
  components/
    ui/                       primitif (button, dialog, sheet, chip, badge, toast)
    brand/                    ring, handwriting, sticker, polaroid, wordmark
    catalog/                  product-card, filter-bar, gallery, price-block, savings-card
    cart/                     titipan-drawer, line-item, wa-preview
    marketing/                announcement-bar, hero, promo-banner, highlight-row, countdown
    social/                   social-button, follow-panel
    admin/                    data-table, product-form, uploader, ring-editor, module-forms, order-inbox
  lib/
    supabase/                 server.ts, browser.ts, admin.ts (service role), types.ts (generated)
    queries/                  products, brands, marketing, collections, settings, orders (baca)
    actions/                  products, marketing, settings, orders, import (tulis, tervalidasi Zod)
    schemas/                  Zod: product, marketing, order, settings, filters
    whatsapp.ts               pembuat pesan dan tautan wa.me
    format.ts                 rupiah, tanggal WIB, slug, persen
    images.ts                 pembentuk URL, sizes, loader
    pricing.ts                harga efektif, hemat, promo fee (sumber logika tunggal)
    utm.ts                    baca dan simpan UTM di sesi
    tracking.ts               kirim event anonim
    auth.ts                   getAdmin(), requireRole()
    rate-limit.ts             pembatas laju
  stores/                     titipan.ts, favorit.ts (Zustand + persist)
  styles/                     globals.css (token @theme)
supabase/
  migrations/                 SQL berversi (lihat DATA_MODEL.md)
  tests/                      uji RLS dan trigger
  seed.sql
scripts/
  import-sheet.ts             impor dari Google Sheet
  rebuild-og.ts               opsional
tests/
  e2e/                        Playwright
legacy/                       situs lama (referensi)
docs/
```

## 6. Aliran data

### 6.1 Baca publik
```
Pembeli ─▶ RSC ─▶ lib/queries/* ─▶ Supabase (anon, RLS) ─▶ v_products_public
```
Query tidak pernah `select *`. Katalog memakai paginasi kursor `(published_at, id)`.

### 6.2 Tulis admin
```
Admin form ─▶ Server Action ─▶ requireRole() ─▶ Zod ─▶ Supabase ─▶ audit trigger
                                      └─▶ revalidateTag(...) ─▶ halaman publik terbarui
```

### 6.3 Pesanan (F3)
```
Titipan (klien) ─▶ POST server action createOrder
   1. rate limit (per IP hash + per nomor WhatsApp)
   2. Zod (nama, nomor, item, idempotency_key)
   3. estimateOrder() di server (harga dari database, bukan dari klien)
   4. insert customers (upsert by whatsapp) + orders + order_items (snapshot) + order_events
   5. kembalikan {number, public_token, whatsapp_url}
Klien ─▶ buka whatsapp_url ─▶ WhatsApp
Klien ─▶ /pesanan/[token]  (status)
```
Harga selalu dihitung ulang di server. Klien tidak pernah dipercaya untuk harga. Jika `idempotency_key` sama, server mengembalikan pesanan yang sudah ada. Detail ada di [ORDERS.md](./ORDERS.md).

### 6.4 Event anonim (F2)
```
Klien ─▶ navigator.sendBeacon('/api/event')  ─▶ validasi ─▶ hash sesi harian ─▶ insert events
```
Tanpa cookie pelacak, tanpa IP tersimpan. Gagal mencatat tidak boleh mengganggu pembeli.

## 7. Strategi cache dan revalidasi

### 7.1 Tag
| Tag | Dibersihkan saat |
|---|---|
| `products` | Produk, varian, foto, tag produk berubah |
| `product:{id}` | Satu produk berubah |
| `taxonomy` | Brand, kategori, tag berubah |
| `marketing` | Announcement, hero, banner, highlight, bio, koleksi berubah |
| `promotions` | Promosi atau harga promo berubah |
| `settings` | Pengaturan berubah |
| `content` | FAQ atau halaman statis berubah |
| `batch` | Batch berubah |

Setiap mutasi admin memanggil `revalidateTag` yang sesuai. Publik melihat perubahan dalam hitungan detik.

### 7.2 Konten berjadwal
Modul marketing dan harga promo punya `starts_at` dan `ends_at`. Tag tidak terpicu sendiri saat waktu tiba, jadi:
- Beranda, `/bio`, dan koleksi memakai `revalidate: 60`.
- Halaman produk memakai `revalidate: 300`, dan harga promo dihitung ulang di klien saat hitung mundur melewati batas.
- Admin yang mengatur jadwal melihat catatan: "Perubahan tampil maksimal 1 menit setelah waktu mulai".

### 7.3 Ketahanan
Bila database tidak terjangkau, ISR menyajikan halaman terakhir yang berhasil (stale-while-revalidate). Halaman dinamis menampilkan layar error yang ramah (lihat DESIGN.md bagian 5.8).

## 8. Gambar

1. **Unggah:** admin memilih foto (kamera atau galeri). Klien mengubah ukuran (sisi panjang maks 2000 px), mengonversi ke WebP, dan menghitung `blur_data_url` (maks 1 KB).
2. **Simpan:** langsung ke Storage lewat URL bertanda tangan. Maks 8 MB. Tipe dicek di klien dan server.
3. **Tayang:** `next/image` dengan `sizes` yang benar, AVIF/WebP, `placeholder="blur"`. Foto hero memakai `priority`.
4. **Alt:** bila kosong, dibentuk dari merek + nama + warna.
5. **Rasio:** kartu 4:5, galeri 4:5, kartu share sesuai format.
6. **Biaya:** batasi ukuran yang diminta. Evaluasi loader Supabase bila biaya optimasi Vercel naik.

## 9. Job terjadwal

| Job | Pelaksana | Jadwal | Tugas |
|---|---|---|---|
| `refresh_daily_stats` | `pg_cron` | Harian 01:00 WIB | Mengisi `daily_stats` dari `events` |
| `purge_old_events` | `pg_cron` | Mingguan | Menghapus `events` lebih dari 13 bulan |
| `close_batches` | `pg_cron` | Tiap 5 menit | Mengubah `batches.status` sesuai waktu |
| `purge_payment_proofs` | `pg_cron` | Mingguan | Menghapus bukti bayar lebih dari 12 bulan setelah selesai |
| `expire_awaiting_payment` | Vercel Cron | Tiap jam | Menandai pesanan yang lewat batas bayar dan memberi tahu admin (F3) |
| `warm_og` | Vercel Cron | Harian | Opsional: memanaskan kartu share produk baru |

Semua job bersifat idempoten dan mencatat hasilnya.

## 10. Autentikasi dan otorisasi

- **Login admin:** Supabase Auth magic link. Hanya email yang ada di `admins` dan `is_active` yang diterima. Pengguna lain yang berhasil login tetap ditolak di middleware.
- **Middleware:** semua `/admin/*` (kecuali `/admin/login`) memeriksa sesi dan keanggotaan `admins`. Gagal berarti redirect ke login.
- **Otorisasi:** `requireRole(...)` di setiap server action. RLS menjadi lapis kedua, bukan satu-satunya.
- **Sesi:** cookie `httpOnly`, `secure`, `sameSite=lax`. Masa berlaku 7 hari, perpanjang saat dipakai.
- **Pembeli:** tanpa akun di F1–F3. Akses ke status pesanan lewat `public_token` acak, bukan nomor urut.

Detail ancaman dan kontrol ada di [SECURITY.md](./SECURITY.md).

## 11. Observabilitas

| Hal | Alat | Catatan |
|---|---|---|
| Error server dan klien | Sentry | Tanpa data pribadi. Menyaring nomor WhatsApp dan nama |
| Performa nyata | Vercel Analytics + Speed Insights | Web Vitals per halaman |
| Performa lab | Lighthouse CI di PR | Gagal bila di bawah 90 |
| Log aplikasi | Log Vercel | Terstruktur (JSON), tanpa data pribadi |
| Log basis data | Dasbor Supabase | Query lambat, penggunaan |
| Event bisnis | Tabel `events` | Lihat [ANALYTICS.md](./ANALYTICS.md) |
| Uptime | Pemeriksa eksternal pada `/api/health` | Memeriksa koneksi DB |

## 12. Kinerja

| Anggaran | Batas |
|---|---|
| LCP (mobile 4G) | < 2,0 dtk |
| CLS | < 0,05 |
| INP | < 200 ms |
| JS awal | < 150 KB gz |
| Foto hero | Satu `priority`, ukuran sesuai viewport |
| Font | `next/font`, `display: swap`, subset latin. Reenie Beanie hanya dimuat saat dipakai |
| Pihak ketiga | Tidak ada di jalur kritis |

Kartu produk memakai `sizes` yang menyesuaikan jumlah kolom. Rak horizontal memuat foto di luar layar dengan `loading="lazy"`.

### 12.1 Kinerja admin

Admin dinamis dan membaca Supabase di setiap halaman, jadi yang menentukan kecepatan adalah **jumlah perjalanan berurutan ke basis data** dikali jarak ke Supabase. Aturannya:

- **Region fungsi Vercel harus sama dengan region Supabase** (Settings → Functions → Function Region). Fungsi di Amerika dengan basis data di Singapura menambah ratusan milidetik pada setiap query, dan halaman admin memakai beberapa query.
- **Satu sesi per permintaan.** `getAdminSession` dan `createServerSupabase` dibungkus `cache` dari React, jadi layout dan halaman berbagi hasilnya. Sesi diverifikasi dengan `getClaims()`: lokal bila proyek memakai kunci tanda tangan asimetris, otomatis jatuh ke `getUser()` bila tidak.
- **Query yang tidak saling bergantung dijalankan dengan `Promise.all`**, bukan `await` berurutan. `getDashboardStats` dulu sekitar sembilan perjalanan berurutan; kini tiga cabang paralel.
- **Bagian berat di-stream.** Blok statistik dasbor ada di dalam `Suspense` dengan skeleton, supaya kartu kesehatan katalog tampil dulu.
- **Setiap rute admin punya kerangka.** `src/app/admin/(panel)/loading.tsx` menutupi semua halaman admin; halaman dengan bentuk khusus boleh menambah `loading.tsx` sendiri. Sidebar tetap tampil saat pindah halaman.
- **Satu perjalanan per aksi.** Aksi admin yang berhasil mengakhiri dengan `done()` / `doneWith()` (`src/lib/actions/done.ts`), yang memanggil `refresh()` dari `next/cache`. Halaman yang sedang dibuka dirender ulang di jawaban aksi yang sama, jadi klien **tidak** memanggil `router.refresh()` setelahnya (dulu: aksi, lalu render ulang, dua perjalanan berurutan). Aksi baru wajib memakai `done()` di jalur berhasil.
- **Berpindah halaman memakai salinan 30 detik** (`experimental.staleTimes`: `dynamic: 30`, `static: 180`). `refresh()` dan `revalidatePath` membuang salinan itu, jadi daftar tidak tertinggal setelah menyimpan.
- **Kebijakan RLS membungkus fungsi pembantu dalam `(select ...)`** (migrasi 0207). `is_admin()`, `admin_role_is(...)` dan `auth.uid()` ditulis sebagai `(select public.is_admin())`; tanpa itu Postgres memanggilnya sekali per baris dan tidak bisa memakai indeks untuk `ORDER BY ... LIMIT`. Tes `performance.test.sql` gagal bila ada kebijakan baru yang menulisnya telanjang.
- **Agregasi di basis data, bukan di Node.** Klik modul dasbor memakai `admin_module_clicks(p_days)` (12 baris, dulu hingga 20.000 baris event), kesehatan katalog memakai `admin_catalog_health()` (satu panggilan, dulu lima). Rekap harian (`refresh_daily_stats`) dihitung ulang paling sering sekali per menit per instance, bukan setiap dasbor dibuka.
- **Daftar hanya mengambil kolom yang tampil.** Inbox pesanan memakai `INBOX_SELECT` (`src/lib/orders/map.ts`): tanpa riwayat, foto, atau alamat. Pesanan lengkap hanya dimuat di halaman detailnya.
- **Konsekuensi:** karena kerangka dikirim sebelum data siap, halaman admin yang tidak ditemukan menjawab HTTP 200 dengan tampilan "Halaman ini tidak ada", bukan kode 404. Itu tidak berdampak pada SEO karena admin di balik login dan `noindex`; tes memeriksa tampilannya.

## 13. Aksesibilitas dan reduced motion

Mengikuti DESIGN.md bagian 8. Setiap alur utama diuji Playwright dengan `reducedMotion: "reduce"` dan dengan axe untuk pelanggaran kritis.

## 14. Lingkungan

| Lingkungan | Tujuan | Data |
|---|---|---|
| Lokal | Pengembangan | Supabase lokal (CLI) + `seed.sql` |
| Preview | Satu per PR (Vercel) | Proyek Supabase `staging` |
| Produksi | Situs publik | Proyek Supabase `production` |

Variabel lingkungan dan langkah penyiapan ada di [DEPLOYMENT.md](./DEPLOYMENT.md).

## 15. Migrasi dari v1

Alur lengkap, pemetaan kolom, dan laporan ada di [MIGRATION.md](./MIGRATION.md). Ringkas: impor sekali dari Sheet, foto diunduh dan dikonversi ke WebP, laporan baris gagal, lalu cutover domain.

## 16. Keputusan arsitektur (ADR ringkas)

| # | Keputusan | Alasan | Alternatif yang ditolak |
|---|---|---|---|
| 1 | Supabase untuk DB, Auth, Storage | Satu platform, RLS, free tier cukup | Neon + R2: lebih banyak bagian |
| 2 | Pesanan dibuat lewat server action, bukan langsung dari klien | Harga dan batas laju harus dipercaya di server | Insert dari klien dengan RLS: sulit membatasi dan memvalidasi harga |
| 3 | Titipan di `localStorage`, pesanan dicatat saat dikirim | Tanpa akun, tanpa data pribadi sebelum perlu | Keranjang di database: butuh identitas |
| 4 | Tidak ada payment gateway | Pemilik mengelola pembayaran sendiri | Midtrans/Xendit: dibatalkan pemilik |
| 5 | Event anonim sendiri, bukan pelacak pihak ketiga | Privasi dan JS awal kecil | GA/PostHog di jalur kritis |
| 6 | Kartu share dengan `next/og` | Tanpa layanan tambahan | Layanan gambar eksternal |
| 7 | Paginasi kursor + tombol "Load more" | URL stabil, footer terjangkau | Infinite scroll |
| 8 | `revalidate` pendek untuk konten berjadwal | Sederhana, cukup | Job yang memicu tag saat jadwal tiba |
| 9 | Snapshot di `order_items` | Riwayat tetap benar walau produk berubah | Referensi langsung ke produk |
| 10 | Admin dan publik satu aplikasi | Satu tim kecil, satu deploy | Dua aplikasi terpisah |
