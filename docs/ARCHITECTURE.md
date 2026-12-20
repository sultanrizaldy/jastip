# Arsitektur

## Stack

| Lapisan | Pilihan | Alasan |
|---|---|---|
| Framework | Next.js (App Router), TypeScript strict | RSC, ISR, metadata API, route handler |
| Styling | Tailwind CSS v4 + CSS variables untuk token | Cepat, token desain terpusat |
| Komponen | Radix UI primitives (gaya shadcn/ui, dimiliki di repo) | Aksesibel, mudah dikustom |
| Animasi | CSS dulu, `motion` hanya untuk interaksi kompleks | Jaga JS awal tetap kecil |
| Database | Supabase Postgres | Relasional, RLS, full-text search |
| Search | Postgres FTS (`tsvector`) + `pg_trgm` untuk typo | Cukup untuk ribuan produk, tanpa layanan tambahan |
| Auth | Supabase Auth (magic link), hanya admin | Tanpa password |
| Storage | Supabase Storage (bucket `product-images`) | Satu platform dengan DB |
| Gambar | `next/image`, format AVIF/WebP, blur placeholder | LCP dan bandwidth |
| State klien | Zustand + `persist` (wishlist) | Ringan |
| Form | React Hook Form + Zod | Validasi dipakai bersama di server |
| Test | Vitest (unit), Playwright (e2e) | |
| Hosting | Vercel | ISR dan image optimization native |
| Paket | pnpm | |
| CI | GitHub Actions: typecheck, lint, test, build | |

## Strategi render

| Halaman | Mode | Catatan |
|---|---|---|
| `/` | ISR | Revalidate lewat tag `products` |
| `/katalog` | Server render + `searchParams` | Query langsung ke Postgres, hasil di-cache per kombinasi filter |
| `/produk/[slug]` | ISR + `generateStaticParams` untuk produk terbaru | Revalidate tag `product:{id}` |
| `/admin/*` | Dinamis, di balik middleware auth | Tanpa cache |

Saat admin menyimpan produk, server action memanggil `revalidateTag`, jadi publik melihat perubahan dalam hitungan detik tanpa menunggu TTL.

## Struktur folder (rencana)

```
src/
  app/
    (public)/            beranda, katalog, produk, statis
    admin/               dashboard, produk, brand, kategori, impor
    api/                 og image, sitemap helper, webhook bila perlu
  components/
    ui/                  primitif (button, dialog, sheet, ...)
    catalog/             product-card, filter-bar, gallery, size-picker
    admin/               form produk, uploader
  lib/
    supabase/            klien server, klien browser, tipe hasil generate
    queries/             fungsi baca (dipakai RSC)
    actions/             server action (tulis, tervalidasi Zod)
    whatsapp.ts          pembuat pesan dan link WA
    format.ts            rupiah, slug, tanggal
    schemas/             Zod
  stores/                wishlist
supabase/
  migrations/            SQL berversi
  seed.sql
scripts/
  import-sheet.ts        impor sekali dari Google Sheet
docs/
```

## Aliran data

```
Admin (form) -> Server Action (Zod) -> Supabase (RLS: hanya admin)
                         \-> revalidateTag -> halaman publik terbarui
Pembeli -> RSC -> queries/* -> Supabase (anon key, RLS: hanya status publik)
```

## Keamanan

- RLS: anon hanya `SELECT` produk berstatus `available` atau `sold_out`. Tulis hanya untuk user yang ada di tabel `admins`.
- Service role key tidak pernah dikirim ke klien. Hanya dipakai di script impor dan server action tertentu.
- Upload dibatasi tipe (jpeg/png/webp) dan ukuran (≤ 8 MB), dikompres di klien sebelum upload.
- Rate limit pada endpoint publik yang menulis (bila ada).

## Migrasi dari v1

1. `scripts/import-sheet.ts` membaca Sheet (CSV export atau endpoint lama).
2. Memetakan kolom (PRODUCT, BRAND, CATEGORY, VARIANT, ORI STORE PRICE, DISCOUNTED STORE PRICE, FEE, SELLING PRICE, STATUS, LINK, IMAGES) ke skema baru.
3. Mengunduh tiap foto, mengubah ke WebP, mengunggah ke Storage.
4. Membuat slug unik, membuat laporan baris gagal.
5. Cutover: pasang domain ke Vercel, simpan v1 sebagai arsip.
