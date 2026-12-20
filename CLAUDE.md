# CLAUDE.md — Jastip Premium v2

Panduan untuk Claude Code dan kontributor. Mulai dari `docs/README.md` (indeks semua dokumen). Wajib dibaca sebelum bekerja: `docs/PRD.md`, `docs/ROADMAP.md`, `docs/ARCHITECTURE.md`, `docs/DATA_MODEL.md`, dan `docs/DESIGN.md`. Baca juga dokumen spesifik tugasmu: `ADMIN`, `ORDERS`, `MARKETING`, `MIGRATION`, `SECURITY`, `TESTING`, `DEPLOYMENT`, `ANALYTICS`, `SEO`, `CONTENT_GUIDE`.

## Proyek

Semi e-commerce jasa titip Jakarta Premium Outlet. Pembeli melihat produk dan mengirim Titipan; **pesanan dicatat sistem, dikonfirmasi manusia**. Admin (pemilik) mengelola katalog, marketing, promosi, dan pesanan lewat `/admin`.

- **Tidak ada payment gateway, sekarang maupun nanti.** Pembayaran dikelola langsung oleh pemilik (transfer atau QRIS), selalu **setelah stok dikonfirmasi**. Sistem hanya menampilkan instruksi, menerima bukti bayar, dan mencatat status.
- **Tidak ada akun pelanggan di v2 (F0–F3).** Akun pelanggan baru di F4 dan butuh pembaruan file ini lebih dulu.
- Admin harus bisa: update katalog (termasuk massal dan impor CSV), marketing (announcement, hero, banner, highlight, `/bio`, link UTM), promosi dan harga, konten, dan pesanan, tanpa developer.

## Status

Fase: **dokumentasi lengkap, siap eksekusi mulai F0**. Peta fase di `docs/ROADMAP.md`: F0 Fondasi · F1 Katalog dan Titipan (menggantikan v1) · F2 Marketing dan pertumbuhan · F3 Semi-commerce · F4 Pelanggan dan operasional lanjutan · F5 Skala. **v2 = F0–F3.**

Arah desain **sudah disetujui pemilik** (tertulis di `docs/DESIGN.md`, acuan visual di canvas). Layar yang belum didesain (seluruh admin, search overlay, wishlist, landing kampanye, layar pesanan F3) **harus dirancang di canvas dan disetujui pemilik dulu** sebelum dibangun.

Rebuild dari situs statis lama (`index.html` + Google Apps Script). File lama dibiarkan sebagai referensi dan **dipindahkan ke `legacy/`** begitu scaffold Next.js dibuat. Jangan mengubah perilakunya.

## PERINTAH UTAMA: desain (berlaku selamanya)

Pemilik proyek serius soal desain. Desain **tidak boleh generik dan tidak boleh terlihat seperti "AI slop"**. Ini mengalahkan semua preferensi lain.

1. **Persetujuan dulu.** Jangan membangun UI final sebelum pemilik menyetujui desainnya secara eksplisit. Eksplorasi dibuat di Claude Design (canvas), bukan langsung di kode. Arah visual utama sudah disetujui dan dicatat di `docs/DESIGN.md`; ikuti apa adanya. Layar baru atau perubahan arah visual tetap butuh persetujuan.
2. **Konsep spesifik.** Setiap arah desain harus berakar pada sesuatu yang nyata dari bisnis jastip (struk, price tag, antrean, chat dengan admin), bukan sekadar kombinasi palet dan font.
3. **Hindari klise:** gradien ungu-biru, kartu rounded seragam di mana-mana, hero tengah dengan dua tombol, emoji sebagai ikon, krem + serif + terakota sebagai default, Inter/Space Grotesk sebagai pilihan aman, layout serba simetris.
4. **Beri pilihan.** Tawarkan beberapa arah yang berbeda secara konsep, jelaskan alasannya, lalu biarkan pemilik memilih.
5. **Tidak ada konten palsu** (testimoni, angka, klaim) tanpa label contoh. Jangan menulis klaim "foto asli" atau sejenisnya di UI. Handle Instagram dan TikTok sementara `@handle.kamu` berlabel contoh sampai pemilik memberi yang asli.
6. **Tanpa dekorasi pita, doodle, atau maskot.** Pakai elemen khas brand di `docs/DESIGN.md` bagian 3.

## Stack

Next.js (App Router) · TypeScript strict · Tailwind v4 · Radix UI · Supabase (Postgres, Auth, Storage) · Zod · Zustand · Vitest · Playwright · pnpm · Vercel.

## Peta dokumen

| Butuh | Baca |
|---|---|
| Tujuan, fitur, fase | `docs/PRD.md`, `docs/ROADMAP.md` |
| Tampilan dan komponen | `docs/DESIGN.md` |
| Kode, rute, cache | `docs/ARCHITECTURE.md` |
| Basis data, RLS | `docs/DATA_MODEL.md`, `docs/SECURITY.md` |
| Layar admin | `docs/ADMIN.md` |
| Pesanan dan pembayaran | `docs/ORDERS.md` |
| Marketing dan promosi | `docs/MARKETING.md`, `docs/CONTENT_GUIDE.md` |
| Impor data lama | `docs/MIGRATION.md` |
| Uji, rilis | `docs/TESTING.md`, `docs/DEPLOYMENT.md` |
| Analitik, SEO | `docs/ANALYTICS.md`, `docs/SEO.md` |

## Perintah (setelah scaffold)

```bash
pnpm dev          # dev server
pnpm typecheck    # tsc --noEmit
pnpm lint         # eslint
pnpm test         # vitest
pnpm e2e          # playwright
pnpm build        # build produksi
pnpm db:types     # generate tipe Supabase
pnpm import:sheet # impor sekali dari Google Sheet
```

## Konvensi

- **Bahasa:** kode, nama variabel, commit, dan komentar dalam Inggris. Teks UI dan dokumen dalam Bahasa Indonesia ("kamu", santai).
- **Server dulu:** gunakan Server Component secara default. `"use client"` hanya untuk interaksi (filter sheet, galeri, wishlist).
- **Akses data:** baca lewat `src/lib/queries/*`, tulis lewat server action di `src/lib/actions/*`. Komponen tidak memanggil Supabase langsung.
- **Validasi:** semua input ditulis dengan skema Zod di `src/lib/schemas`, dipakai di form dan server action.
- **Harga:** integer rupiah. Format hanya lewat `lib/format.ts`.
- **Gaya:** pakai token CSS dari `DESIGN.md`. Jangan hardcode warna atau ukuran.
- **Gambar:** selalu `next/image` dengan `sizes` yang benar dan `alt` bermakna.
- **Cache:** setiap mutasi memanggil `revalidateTag` yang sesuai.
- **Komponen:** file kecil, satu tanggung jawab, props bertipe eksplisit. Hindari abstraksi sebelum ada pemakaian kedua.

## Aturan keras

1. Jangan commit rahasia. `SUPABASE_SERVICE_ROLE_KEY` hanya di server dan script, tidak pernah di kode klien atau variabel `NEXT_PUBLIC_*`.
2. Setiap tabel baru wajib punya RLS dan migrasi di `supabase/migrations`.
3. Jangan mengubah skema tanpa migrasi dan pembaruan `docs/DATA_MODEL.md`.
4. Jangan menambah dependensi besar tanpa alasan. Pantau JS awal < 150 KB gz.
5. Aksesibilitas bukan opsional: fokus terlihat, target sentuh ≥ 44 px, `prefers-reduced-motion`.
6. Perubahan UI dicek di viewport 375 px lebih dulu.
7. Harga dan pesanan **dihitung ulang di server**. Jangan percaya harga dari klien.
8. Tidak ada payment gateway. Jangan menambah integrasi pembayaran otomatis.
9. Data pribadi pembeli (F3) tidak masuk log, event analitik, atau Sentry.
10. Perubahan skema mengikuti pola expand → migrate → contract (`docs/DEPLOYMENT.md` bagian 4).

## Definition of done

- `typecheck`, `lint`, `test` lulus.
- Fitur teruji di mobile 375 px dan desktop.
- Tidak ada regresi Lighthouse mobile di bawah 90.
- Dokumen terkait diperbarui bila perilaku atau skema berubah.
- Desain sesuai yang disetujui pemilik. Uji RLS ada untuk tabel atau policy baru (`docs/TESTING.md` bagian 10).

## Git

Branch kerja: `claude/<topik>`. Commit kecil dan deskriptif (imperatif, Inggris). PR hanya dibuat atas permintaan, **pemilik yang merge**. Jangan push ke `main`.

## Variabel lingkungan

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=      # server saja
NEXT_PUBLIC_SITE_URL=
NEXT_PUBLIC_WA_NUMBER=6285121804117
```
