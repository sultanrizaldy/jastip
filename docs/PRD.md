# PRD — Jastip Premium v2 (Rebuild)

> Status: **Draft v0.1** · Bahasa: Indonesia · Owner: Sultan
> Dokumen terkait: [ARCHITECTURE](./ARCHITECTURE.md) · [DATA_MODEL](./DATA_MODEL.md) · [DESIGN](./DESIGN.md) · [ROADMAP](./ROADMAP.md) · [../CLAUDE.md](../CLAUDE.md)

## 1. Latar belakang

Jastip Premium adalah katalog jasa titip untuk Jakarta Premium Outlet (JPO). Versi 1 berupa satu file `index.html` yang membaca data dari Google Sheet lewat Apps Script.

Masalah versi 1:

| Masalah | Dampak |
|---|---|
| Apps Script butuh 1–3 detik per request, tanpa indeks atau query | Halaman lambat, sulit menambah filter dan search |
| Seluruh katalog diunduh ke browser, lalu difilter di client | Tidak scalable untuk ribuan produk |
| Foto dari URL eksternal tanpa pipeline optimasi | LCP buruk, foto sering gagal dimuat |
| Admin mengedit lewat spreadsheet | Rawan salah kolom, tanpa validasi, tanpa upload foto |
| Satu file monolit 3.300 baris | Sulit dirawat dan diuji |
| Tidak ada URL per produk | Tidak bisa dibagikan, tidak terindeks Google |

## 2. Tujuan

1. **Cepat**: LCP < 2,0 dtk di 4G (Moto G Power, Lighthouse mobile).
2. **Scalable**: mulus dengan ≥ 5.000 produk tanpa mengubah arsitektur.
3. **Mudah dikelola**: admin menambah produk beserta foto dari HP dalam < 2 menit.
4. **Mudah dibagikan**: setiap produk punya URL sendiri dengan preview OG yang bagus untuk IG, TikTok, dan WA.
5. **Konversi**: dari lihat produk sampai pesan WA dalam ≤ 3 tap.

## 3. Bukan tujuan (v2)

- Payment gateway, ongkir otomatis, dan akun pelanggan.
- Aplikasi mobile native.
- Multi-bahasa (UI hanya Bahasa Indonesia).
- Marketplace multi-penjual (disiapkan di skema, tidak dibangun).

## 4. Persona

**Pembeli (utama)**: usia 18–30, datang dari link bio Instagram, story, atau TikTok. Hampir 100% mobile. Ingin melihat foto cepat, tahu harga akhir, dan langsung tanya admin lewat WA.

**Admin (Sultan dan tim)**: mengelola produk di sela aktivitas. Sering input dari HP saat di JPO. Butuh form cepat, upload foto langsung dari kamera, dan toggle status.

## 5. Fitur

### MVP (wajib untuk rilis)

**Publik**
- Beranda: hero, produk terbaru, brand unggulan, kategori.
- Katalog `/katalog` dengan filter (kategori, brand, ukuran, rentang harga), sort, dan search. Filter tersimpan di URL agar bisa dibagikan.
- Halaman produk `/produk/[slug]`: galeri, pilihan ukuran, harga, status stok, dan tombol "Titip via WhatsApp".
- Wishlist lokal (tanpa login), dengan opsi "kirim wishlist ke WA" sebagai satu pesan.
- Halaman statis: cara kerja, FAQ, tentang.
- SEO: metadata per halaman, sitemap, JSON-LD `Product`, gambar OG dinamis.
- Pesan WA otomatis berisi nama produk, ukuran, harga, dan link produk.

**Admin** (`/admin`, login)
- Login (Supabase Auth, email magic link).
- CRUD produk: info, varian ukuran, harga, status.
- Upload multi-foto (drag-and-drop, kamera HP), atur urutan, kompresi di client.
- CRUD brand dan kategori.
- Aksi massal: sembunyikan, tandai habis.
- Impor sekali dari Google Sheet lama.

### V1.1
- Notifikasi "restock" lewat WA, tombol "Request barang" (form permintaan tenant lain).
- Testimoni dikelola dari admin.
- Dashboard ringkas: produk paling banyak diklik WA.

### Nanti
- Order tercatat dan status pelacakan.
- Multi-admin dengan role.
- Akun pelanggan dan riwayat titipan.

## 6. Alur utama

1. **Temukan**: pembeli membuka link IG, masuk beranda atau langsung ke halaman produk.
2. **Pilih**: memfilter di katalog, membuka produk, memilih ukuran.
3. **Pesan**: tap "Titip via WhatsApp", WA terbuka dengan pesan terisi. Admin membalas dan memproses di luar sistem.

## 7. Persyaratan non-fungsional

| Area | Target |
|---|---|
| Performa | LCP < 2,0 dtk, CLS < 0,05, INP < 200 ms, JS awal < 150 KB gz |
| Aksesibilitas | WCAG 2.2 AA, navigasi keyboard, `prefers-reduced-motion` |
| SEO | Semua halaman publik di-render server, ISR dengan revalidate on-demand saat admin menyimpan |
| Keamanan | RLS aktif di semua tabel, route admin dilindungi, validasi Zod di server |
| Ketersediaan | Katalog tetap tampil dari cache bila database sedang bermasalah |
| Privasi | Tanpa menyimpan data pribadi pembeli di MVP |

## 8. Metrik keberhasilan

- Tap "Titip via WhatsApp" per sesi produk (baseline diukur di v1).
- Waktu rata-rata admin menambah satu produk.
- Skor Lighthouse mobile ≥ 90 untuk Performance, A11y, dan SEO.
- Persentase kunjungan organik dari Google (hampir 0 di v1).

## 9. Risiko

| Risiko | Mitigasi |
|---|---|
| Foto lama di URL eksternal hilang saat migrasi | Script impor mengunduh ulang foto ke storage sendiri, lalu laporan foto gagal |
| Free tier Supabase/Vercel terlampaui | Pantau penggunaan, siapkan opsi R2 untuk foto |
| Biaya image optimization Vercel | Pakai `next/image` dengan ukuran terbatas dan format AVIF/WebP, evaluasi loader Supabase bila perlu |
| Admin kesulitan dengan UI baru | Uji bersama admin sebelum cutover, simpan v1 selama masa transisi |

## 10. Pertanyaan terbuka

1. Nama domain final dan apakah `jastippremium.netlify.app` perlu redirect?
2. Perlu stok per ukuran (angka) atau cukup tersedia atau habis?
3. Apakah harga ditampilkan sebagai satu harga jual saja, atau juga harga toko dan hemat?
4. Siapa saja admin awal, dan apakah tim perlu role berbeda?
5. Apakah analytics pihak ketiga (PostHog/GA) diinginkan, atau cukup Vercel Analytics?
6. ~~Pilihan final palet dan tipografi~~ Terjawab: lihat [DESIGN.md](./DESIGN.md).
