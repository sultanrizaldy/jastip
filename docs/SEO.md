# SEO

> Status: **Draft v0.1**. Dasar di **F1**, diperluas di F2.
> Dokumen terkait: [PRD](./PRD.md) · [ARCHITECTURE](./ARCHITECTURE.md) · [MARKETING](./MARKETING.md) · [CONTENT_GUIDE](./CONTENT_GUIDE.md)

## 1. Tujuan
Situs lama tidak punya URL per produk, jadi nyaris tidak terindeks Google. Target v2: setiap produk, brand, kategori, dan koleksi bisa ditemukan, dibagikan, dan tampil rapi di hasil pencarian dan di pratinjau tautan (WhatsApp, Instagram, TikTok).

## 2. URL

| Halaman | Pola | Catatan |
|---|---|---|
| Beranda | `/` | |
| Katalog | `/katalog`, `/katalog/{kategori}` | Filter lewat query, tidak diindeks (lihat 5) |
| Produk | `/produk/{slug}` | Slug dari merek + nama + warna, stabil setelah terbit |
| Brand | `/brand/{slug}` | F2 |
| Koleksi | `/koleksi/{slug}` | F2 |
| Statis | `/cara-kerja`, `/faq`, `/tentang`, `/kontak`, `/privasi`, `/syarat` | |
| Bio | `/bio` | `noindex` |
| Pesanan | `/pesanan/{token}` | `noindex`, tanpa cache |

- Huruf kecil, tanda hubung, tanpa tanda baca. Karakter berdiakritik disederhanakan.
- Slug berubah sebelum terbit boleh. Setelah terbit, perubahan memicu **redirect 301** dari slug lama (`slug_redirects` di F2, atau disimpan di tabel pengalihan).
- Produk yang diarsipkan: jawab 410 bila tidak punya pengganti, atau 301 ke kategori.
- Produk habis (`sold_out`) tetap tayang dengan `availability: OutOfStock`.

## 3. Metadata

Dibentuk lewat metadata API Next.js, dari data dan templat di Pengaturan (`public.seo`).

| Halaman | `title` | `description` |
|---|---|---|
| Beranda | `Jastip Premium · Jasa Titip Jakarta Premium Outlet` | Dari Pengaturan |
| Produk | `{Merek} {Nama} {Warna} · Jastip Premium` | `{Nama} dari JPO Alam Sutera, {harga}. Hemat {N}% dibanding e-commerce.` (bagian hemat hanya bila ada) |
| Katalog / kategori | `{Kategori} · Jastip Premium` | Dari deskripsi kategori |
| Brand | `{Merek} di JPO · Jastip Premium` | Dari deskripsi merek |
| Koleksi | `{Judul} · Jastip Premium` | `seo_description` atau subjudul |

Aturan: judul ≤ 60 karakter, deskripsi ≤ 155. Tanpa kata kunci berulang. Tidak ada klaim yang tidak benar.

Semua halaman punya `canonical`, `og:title`, `og:description`, `og:image`, `og:type`, `twitter:card=summary_large_image`, `lang=id`.

## 4. Data terstruktur (JSON-LD)

- **Produk:** `Product` dengan `name`, `brand`, `image` (semua foto), `description`, `sku` (`legacy_id` bila ada), dan `offers`:
  - `price` = harga efektif, `priceCurrency: "IDR"`, `availability` (`InStock`, `OutOfStock`, `LimitedAvailability`), `url`.
  - `priceValidUntil` bila promo aktif.
  - **Tidak** memakai `aggregateRating` atau `review` sampai ada ulasan asli (F4).
- **Beranda:** `Organization` (nama, logo, tautan sosial dari Pengaturan) dan `WebSite` dengan `SearchAction`.
- **Katalog, brand, koleksi:** `BreadcrumbList`. Koleksi memakai `ItemList`.
- **FAQ:** `FAQPage` dari tabel `faqs` yang aktif.
- **Toko fisik:** `LocalBusiness` hanya bila alamat dan jam sudah diisi dan benar.

Divalidasi dengan Rich Results Test di CI atau pemeriksaan manual sebelum rilis.

## 5. Pengindeksan

| Halaman | Indeks |
|---|---|
| Beranda, produk, kategori, brand, koleksi, halaman statis | Ya |
| Katalog dengan filter, sort, atau paginasi di query | `noindex, follow`, `canonical` ke halaman dasar |
| Hasil pencarian `/cari` | `noindex, follow` |
| `/bio`, `/pesanan/*`, `/admin/*`, pratinjau, `/go/*`, `/api/*` | `noindex` (dan diblokir di `robots.txt` untuk admin dan API) |
| Halaman 404 | `noindex` |

- `sitemap.xml` dibuat dinamis: produk tayang (dengan `lastmod` dari `updated_at`), kategori, brand, koleksi, halaman statis. Dipecah per jenis bila > 5.000 URL.
- `robots.txt` menunjuk ke sitemap dan memblokir `/admin`, `/api`, `/go`, `/pesanan`.
- Paginasi katalog memakai `rel=canonical` ke halaman dasar, bukan `rel=next/prev`.

## 6. Gambar
- `alt` bermakna: `{merek} {nama} {warna}` (atau teks khusus admin).
- Nama berkas deskriptif tidak wajib karena disimpan dengan UUID, tetapi `alt` dan `og:image:alt` wajib.
- Foto utama dimuat `priority` di halaman produk. Ukuran lewat `sizes`.
- Kartu share OG (1200×630) otomatis per produk.

## 7. Performa sebagai faktor SEO
Mengikuti target di ARCHITECTURE.md bagian 12: LCP < 2,0 dtk, CLS < 0,05, INP < 200 ms. Lighthouse SEO ≥ 90 di CI.

## 8. SEO lokal
- Penyebutan "Jakarta Premium Outlet", "Alam Sutera", dan "jasa titip" secara alami di judul, deskripsi, dan halaman Tentang.
- Tautan peta dan jam di halaman Kontak dan footer bila diisi.
- Profil Google Business (di luar situs) disarankan dan dihubungkan dari halaman Kontak.

## 9. Konten
- Halaman brand dan koleksi memuat satu paragraf pengantar asli (bukan teks tempelan berulang).
- Deskripsi produk ditulis khas, bukan disalin dari tenant. Singkat dan faktual.
- Blog dan landing SEO ada di F5.

## 10. Pengalihan domain
Saat cutover, `jastippremium.netlify.app` dialihkan **301** ke domain baru. Situs lama tidak punya URL per produk, jadi tidak ada tautan produk lama yang harus dipetakan. Daftarkan domain baru di Google Search Console dan kirim sitemap.

## 11. Pengujian
- Lighthouse SEO ≥ 90 di CI.
- Uji otomatis: setiap halaman publik punya `title`, `description`, `canonical`, JSON-LD valid.
- Uji manual sebelum rilis: pratinjau tautan di WhatsApp, Instagram, dan TikTok, serta Rich Results Test untuk satu produk.

## 12. Kriteria selesai F1
- Semua halaman publik punya metadata dan canonical yang benar.
- Produk memiliki JSON-LD valid dan kartu OG dinamis.
- `sitemap.xml` dan `robots.txt` benar. Halaman yang tidak boleh diindeks memang `noindex`.
- Lighthouse SEO ≥ 90 di mobile.
