# Migrasi dari Situs Lama (v1)

> Status: **Draft v0.2**. Skrip `scripts/import-sheet.ts` dan pemetaan `scripts/lib/sheet-map.ts` sudah ada dan teruji; `--dry-run` terhadap Sheet sungguhan: 110 baris, 98 tampil, 1 sembunyi, 11 draft, 0 dilewati, 1 ID ganda terdeteksi.
> Dokumen terkait: [DATA_MODEL](./DATA_MODEL.md) · [ARCHITECTURE](./ARCHITECTURE.md) · [ADMIN](./ADMIN.md) bagian 6.5 · [DEPLOYMENT](./DEPLOYMENT.md)

## 1. Tujuan

Memindahkan katalog dari Google Sheet (lewat Apps Script) ke Supabase **sekali**, lengkap dengan foto, lalu menghentikan ketergantungan pada Sheet. Impor harus bisa diulang dengan aman (idempoten) selama masa transisi, dan menghasilkan laporan yang jelas.

## 2. Sumber data

Situs lama membaca satu endpoint Apps Script (`window.JP_API` di `index.html`) yang mengembalikan JSON `{ data: [...], testimoni: [...] }`.

Keadaan data saat diperiksa (angka bisa berubah, periksa ulang sebelum impor):

| Hal | Temuan |
|---|---|
| Jumlah baris | 110 |
| Status | `tampil` 98 · `sembunyi` 1 · **kosong 11** |
| Kategori | Shoes 85 · Slipper 10 · Bag 10 · Shirt 4 · Wallet 1 |
| Foto | Satu URL per produk (`lh3.googleusercontent.com/d/<id>=w1200`), 110 dari 110 terisi |
| Harga e-commerce | 24 baris terisi |
| Tautan sumber (`link`) | Semua kosong |
| ID ganda | `JMSMQBNSN838` muncul dua kali |
| Testimoni | Array kosong |
| Ukuran | **Tidak ada** di data. Kolom `variant` berisi warna |

Kolom sumber: `id`, `brand`, `category`, `product`, `variant`, `ori store price`, `discounted store price`, `fee`, `selling price`, `e-commerce price`, `selisih`, `link`, `images`, `status`.

## 3. Pemetaan kolom

| Sumber (Sheet) | Tujuan (`products`) | Aturan |
|---|---|---|
| `id` | `legacy_id` | Kunci pencocokan impor. Bila ganda, lihat bagian 5 |
| `brand` | `brand_id` | Cari atau buat merek berdasarkan nama (tidak peka huruf besar-kecil, spasi dirapikan) |
| `category` | `category_id` | Pemetaan di bawah |
| `product` | `name` | Awalan merek dibuang bila nama dimulai dengan merek ("Adidas Campus 00s" menjadi "Campus 00s") |
| `variant` | `color` | Langsung |
| `ori store price` | `store_price` | Integer rupiah |
| `discounted store price` | `store_sale_price` | Kosong atau 0 menjadi null |
| `fee` | `fee` | |
| `selling price` | `selling_price` | Disimpan apa adanya, **tidak dihitung ulang** |
| `e-commerce price` | `ecommerce_price` | Kosong atau 0 menjadi null |
| `selisih` | — | Diabaikan. `save_pct` dihitung ulang oleh database |
| `link` | `ecommerce_url` | Hanya bila berupa URL valid |
| `images` | `product_images` | Diunduh, dikonversi, diunggah (bagian 6) |
| `status` | `status` | Pemetaan di bawah |
| — | `slug` | Dibuat dari merek + nama + warna |
| — | `published_at` | Diisi waktu impor untuk `available` |

**Kategori:**

| Sheet | Kategori baru |
|---|---|
| Shoes | Sneakers |
| Slipper | Slippers |
| Bag | Bags |
| Shirt | Baju |
| Wallet | Dompet |

> Asumsi: semua "Shoes" adalah sneakers. Konfirmasi dengan pemilik. Bila ada sepatu jenis lain, kategori bisa dipecah setelah impor lewat aksi massal.

**Status:**

| Sheet | Status baru | Catatan |
|---|---|---|
| `tampil` | `available` | |
| `sembunyi` | `hidden` | |
| kosong | `draft` | **Tidak diterbitkan otomatis.** Masuk daftar "perlu ditinjau" di laporan |

## 4. Pembersihan dan validasi

Baris dilewati atau ditandai bila:

| Kondisi | Tindakan |
|---|---|
| Merek atau nama kosong | Dilewati, masuk laporan |
| `selling price` kosong, 0, atau bukan angka | Dilewati, masuk laporan |
| `discounted store price` > `ori store price` | Diimpor sebagai `draft`, ditandai peringatan |
| `selling price` < `discounted store price` + `fee` | Diimpor, ditandai peringatan "harga janggal" |
| `e-commerce price` ≤ `selling price` | Diimpor, `ecommerce_price` dibiarkan, `save_pct` menjadi null (tidak ada hemat) |
| Teks berisi spasi ganda atau tepi | Dirapikan |
| Foto gagal | Produk tetap diimpor sebagai `draft` tanpa foto, masuk laporan foto gagal |

## 5. ID ganda

`JMSMQBNSN838` muncul dua kali. Aturan:
1. Bila kedua baris identik (merek, nama, warna, harga), gabungkan menjadi satu.
2. Bila berbeda (misalnya warna lain), impor keduanya. Yang kedua mendapat `legacy_id` dengan akhiran `-2`, dan keduanya masuk laporan agar ditinjau.

## 6. Pemindahan foto

Foto lama ada di Google Drive (`lh3.googleusercontent.com`), bisa hilang atau berubah.

1. Unduh dengan parameter lebar 1600 (`=w1600`). Batas waktu 20 dtk, coba ulang 3 kali dengan jeda bertambah.
2. Validasi: tipe gambar nyata (bukan halaman HTML), lebar ≥ 640 px, ukuran > 5 KB.
3. Konversi ke WebP, sisi panjang maks 2000 px, hitung `blur_data_url`.
4. Unggah ke `product-images/{product_id}/{uuid}.webp`.
5. Simpan `width`, `height`, `sort_order = 0`, `alt` kosong (dibentuk otomatis).
6. Gagal setelah percobaan ulang: catat URL dan alasannya.

Hanya satu foto per produk di sumber. Foto tambahan ditambahkan admin setelah impor.

## 7. Skrip impor

`scripts/import-sheet.ts` dijalankan dengan `pnpm import:sheet`. Memakai service role key (hanya di lingkungan lokal atau CI, tidak pernah di klien).

```
pnpm import:sheet --dry-run              # hanya validasi, tidak menulis
pnpm import:sheet                        # impor sungguhan
pnpm import:sheet --only=L353,M124       # subset berdasarkan legacy_id
pnpm import:sheet --skip-images          # tanpa foto: produk `tampil` tetap draft sampai punya foto
pnpm import:sheet --force                # timpa produk yang sudah disunting admin
pnpm import:sheet --file=Produk.xlsx     # baca dari file Excel hasil unduhan Sheet, bukan dari API lama
pnpm import:sheet --retry-images         # (belum ada) impor ulang biasa sudah mencoba foto yang belum ada
```

**Dari file Excel (`--file`).** Unduh Sheet lama sebagai `.xlsx`, lalu jalankan `--dry-run --file=...` dulu. Skrip hanya membaca sheet yang kepalanya memuat kolom `BRAND` dan `PRODUCT`; sheet lain di file yang sama (misalnya daftar pengguna lama berisi hash sandi) **tidak dibuka**. Bila ada lebih dari satu sheet mirip katalog, skrip berhenti dan meminta menyisakan satu. Baris yang hanya berisi `ID` (kerangka kosong dari Sheet lama) dilewati otomatis. Jangan simpan file `.xlsx` di dalam repositori.


Sifat:
- **Idempoten:** dicocokkan dengan `legacy_id`. Menjalankan ulang memperbarui, tidak menggandakan.
- **Tidak menimpa suntingan admin:** bila produk sudah pernah diubah admin (`updated_by` bukan skrip), bidang yang diubah admin tidak ditimpa kecuali `--force`.
- **Dry run** menampilkan jumlah dibuat, diperbarui, dilewati, dan peringatan, tanpa menulis.
- Menulis satu baris `import_runs` dengan statistik dan laporan.
- Berjalan dalam kelompok (misalnya 10 foto paralel) agar tidak membebani sumber.

## 8. Laporan impor

Disimpan di `import_runs.report` dan ditampilkan di `/admin/produk/impor`. Isi:

| Bagian | Isi |
|---|---|
| Ringkasan | Total, dibuat, diperbarui, dilewati, foto gagal, peringatan |
| Dilewati | Baris, alasan |
| Perlu ditinjau | 11 baris berstatus kosong, ID ganda, harga janggal |
| Foto gagal | URL, kode galat, tombol "Coba lagi" |
| Slug | Slug yang berubah karena bentrok |

Target keberhasilan: **foto gagal < 2%** dari total.

## 9. Setelah impor: pekerjaan admin

Data lama tidak memuat beberapa hal yang dipakai desain baru. Admin melengkapinya secara bertahap:

| Hal | Cara |
|---|---|
| Ukuran per produk | Editor produk, atau impor CSV kolom `sizes` |
| Foto tambahan | Editor produk |
| Penanda ring dan catatan tulisan tangan | Editor produk (untuk produk unggulan dulu) |
| Harga e-commerce yang kosong | Editor, atau CSV. Hanya produk yang punya pembanding yang menampilkan "Save N%" |
| Tag dan koleksi | Aksi massal |
| 11 produk tanpa status | Tinjau, lalu terbitkan atau arsipkan |

## 10. Rencana cutover

| Langkah | Detail |
|---|---|
| 1 | Impor ke proyek Supabase **staging**. Tinjau laporan dan hasil di preview |
| 2 | Perbaiki data (ID ganda, status kosong, foto gagal) |
| 3 | Impor ke **produksi** setelah F1 lolos kriteria selesai |
| 4 | Uji bersama admin: tambah produk, ubah harga, aksi massal |
| 5 | Pindahkan domain ke Vercel. Pasang **redirect 301** dari alamat lama ke baru |
| 6 | Pertahankan situs lama (Netlify) hidup selama masa transisi, mis. 2 minggu |
| 7 | Bekukan Sheet (hanya baca) lalu arsipkan. Jalankan impor akhir sebelum dibekukan |
| 8 | Pindahkan `index.html` ke `legacy/` di repo. Jangan ubah perilakunya |

**Prasyarat sebelum langkah 1 (status saat ini):**

| Prasyarat | Status |
|---|---|
| Proyek Supabase staging dan produksi, migrasi 0001–0007 diterapkan (`supabase db push`) | belum, menunggu akun |
| `pnpm db:types` dijalankan dan tipe dikomit | belum |
| Admin pertama dimasukkan ke tabel `admins` (peran owner) | belum |
| Variabel lingkungan Vercel diisi (DEPLOYMENT) dan `JASTIP_FIXTURES` **tidak** diset | belum |
| `pnpm import:sheet --dry-run`: 110 baris (98 tampil, 1 sembunyi, 11 draf), 1 ID ganda untuk diputuskan pemilik | ✔ terukur |
| Pemetaan kategori impor (mis. Shoes → Sneakers) dikonfirmasi pemilik | belum |
| Domain produksi dan `NEXT_PUBLIC_SITE_URL` | belum |
| Handle Instagram dan TikTok asli menggantikan `@handle.kamu` | belum |
| Kebijakan privasi dan Syarat (E1.18) | belum, butuh desain dan tinjauan hukum |

**Rollback:** bila ada masalah serius, kembalikan DNS ke situs lama. Karena Sheet tidak diubah selama transisi, tidak ada data yang hilang.

## 11. Apa yang tidak dimigrasi

- **Testimoni:** array kosong di sumber. Tidak ada yang dipindahkan. Testimoni baru hanya dari data asli (F4).
- **Pesanan lama:** hidup di chat WhatsApp, tidak ada di Sheet.
- **Perilaku situs lama:** tidak dipertahankan. Situs lama dibiarkan sebagai referensi.

## 12. Risiko

| Risiko | Mitigasi |
|---|---|
| Foto Drive diblokir atau kuota terlampaui saat mengunduh | Unduh bertahap dengan jeda, coba ulang, laporan foto gagal. Simpan salinan foto di repositori privat atau storage cadangan |
| Kategori salah pemetaan | Konfirmasi pemetaan dengan pemilik, perbaiki lewat aksi massal |
| Sheet diubah admin selama transisi | Impor ulang idempoten. Bekukan Sheet sebelum impor akhir |
| Skrip menimpa suntingan admin | Aturan "tidak menimpa", `--dry-run` wajib sebelum impor produksi |
| Slug berubah merusak tautan lama | Situs lama tidak punya URL per produk, jadi tidak ada tautan yang rusak. Slug baru stabil sejak terbit |
