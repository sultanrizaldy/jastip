# CLAUDE.md — Jastip Premium v2

Panduan untuk Claude Code dan kontributor. Baca dulu `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/DATA_MODEL.md`, dan `docs/DESIGN.md`.

## Proyek

Katalog jasa titip Jakarta Premium Outlet. Pembeli melihat produk, lalu memesan lewat WhatsApp. Admin mengelola produk lewat `/admin`. Tidak ada payment gateway dan tidak ada akun pelanggan di v2.

## Status

Rebuild dari situs statis lama (`index.html` + Google Apps Script). File lama dibiarkan sebagai referensi dan **dipindahkan ke `legacy/`** begitu scaffold Next.js dibuat. Jangan mengubah perilakunya.

## PERINTAH UTAMA: desain (berlaku selamanya)

Pemilik proyek serius soal desain. Desain **tidak boleh generik dan tidak boleh terlihat seperti "AI slop"**. Ini mengalahkan semua preferensi lain.

1. **Persetujuan dulu.** Jangan push, commit, atau membangun UI final sebelum pemilik menyetujui arah desain secara eksplisit. Eksplorasi dibuat di Claude Design (canvas), bukan langsung di kode.
2. **Konsep spesifik.** Setiap arah desain harus berakar pada sesuatu yang nyata dari bisnis jastip (struk, price tag, antrean, chat dengan admin), bukan sekadar kombinasi palet dan font.
3. **Hindari klise:** gradien ungu-biru, kartu rounded seragam di mana-mana, hero tengah dengan dua tombol, emoji sebagai ikon, krem + serif + terakota sebagai default, Inter/Space Grotesk sebagai pilihan aman, layout serba simetris.
4. **Beri pilihan.** Tawarkan beberapa arah yang berbeda secara konsep, jelaskan alasannya, lalu biarkan pemilik memilih.
5. **Tidak ada konten palsu** (testimoni, angka, klaim) tanpa label contoh.

## Stack

Next.js (App Router) · TypeScript strict · Tailwind v4 · Radix UI · Supabase (Postgres, Auth, Storage) · Zod · Zustand · Vitest · Playwright · pnpm · Vercel.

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

## Definition of done

- `typecheck`, `lint`, `test` lulus.
- Fitur teruji di mobile 375 px dan desktop.
- Tidak ada regresi Lighthouse mobile di bawah 90.
- Dokumen terkait diperbarui bila perilaku atau skema berubah.

## Git

Branch kerja: `claude/<topik>`. Commit kecil dan deskriptif (imperatif, Inggris). PR hanya dibuat atas permintaan.

## Variabel lingkungan

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=      # server saja
NEXT_PUBLIC_SITE_URL=
NEXT_PUBLIC_WA_NUMBER=6285121804117
```
