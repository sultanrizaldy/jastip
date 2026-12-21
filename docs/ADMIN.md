# Admin — Spesifikasi Dashboard

> Status: **Draft v0.2**. Rancangan visual admin (board A0–A11) **disetujui pemilik**. Bagian 18 mencatat rancangannya agar bisa direproduksi.
> Dokumen terkait: [PRD](./PRD.md) bagian 2.3 · [DATA_MODEL](./DATA_MODEL.md) · [ARCHITECTURE](./ARCHITECTURE.md) · [MARKETING](./MARKETING.md) · [ORDERS](./ORDERS.md) · [SECURITY](./SECURITY.md)

## 1. Tujuan

Pemilik dan tim bisa **memperbarui katalog, menjalankan marketing dan promosi, dan memproses pesanan sendiri dari web**, tanpa developer dan tanpa spreadsheet. Admin sering bekerja dari HP saat berada di JPO, jadi admin **mobile dulu**.

Target yang bisa diukur:
- Menambah satu produk lengkap dengan foto dari HP dalam **< 2 menit**.
- Membuat satu kampanye (banner + hero slide + harga promo + `/bio` + link UTM) dalam **< 15 menit**.
- Mengubah harga atau status 50 produk sekaligus dalam **< 3 menit**.
- Memproses satu pesanan (konfirmasi stok sampai kirim notifikasi) dalam **< 3 menit** (F3).

## 2. Prinsip

1. **Cepat di HP.** Target sentuh ≥ 44 px, form satu kolom, tombol utama menempel di bawah, kamera langsung dari form.
2. **Aman dari salah klik.** Tindakan merusak butuh konfirmasi dan bisa dibatalkan (undo 10 detik) bila memungkinkan. Tidak ada hapus permanen untuk produk dan pesanan.
3. **Pratinjau sebelum terbit.** Setiap modul publik punya pratinjau yang sama dengan tampilan sungguhan.
4. **Draf dan jadwal.** Hampir semua konten bisa disimpan sebagai draf dan dijadwalkan.
5. **Jelas siapa mengubah apa.** Semua perubahan penting tercatat di audit log.
6. **Gaya sama dengan situs.** Memakai token dan komponen dari DESIGN.md, tetapi lebih padat dan fungsional. Tetap tidak generik.
7. **Satu bahasa.** Antarmuka admin dalam Bahasa Indonesia, istilah teknis umum boleh Inggris (Draft, Publish, Bulk).

## 3. Peran dan izin

| Kemampuan | Owner | Editor | Cashier |
|---|---|---|---|
| Lihat dashboard | ✔ | ✔ | ✔ (ringkas) |
| Produk, brand, kategori, tag, koleksi | ✔ | ✔ | lihat |
| Impor dan ekspor | ✔ | ✔ | — |
| Marketing (modul, `/bio`, link UTM) | ✔ | ✔ | — |
| Promosi dan harga promo | ✔ | ✔ | — |
| FAQ dan halaman statis | ✔ | ✔ | — |
| Pengaturan toko, sosial, template pesan | ✔ | sebagian (sosial, template) | — |
| Rekening dan QRIS | ✔ | — | lihat |
| Pesanan: lihat | ✔ | ✔ | ✔ |
| Pesanan: konfirmasi stok dan ubah status | ✔ | ✔ | ✔ |
| Pembayaran: catat dan verifikasi | ✔ | — | ✔ |
| Pelanggan | ✔ | lihat | lihat |
| Audit log | ✔ | — | — |
| Tim dan peran | ✔ | — | — |

F1–F2 hanya memakai `owner` dan `editor`. `cashier` dan undangan lewat email baru di F4 (sampai itu, owner menambah admin lewat Supabase).

## 4. Navigasi

**Desktop:** sidebar kiri, grup bisa dilipat.
**Mobile:** bar bawah lima tab (Dashboard, Produk, Pesanan, Marketing, Lainnya) + tombol tambah (+) mengambang untuk "Tambah cepat".

```
Dashboard
Produk
  ├ Semua produk
  ├ Tambah cepat
  ├ Impor dan ekspor
  ├ Brand
  ├ Kategori
  ├ Tag
  └ Koleksi
Marketing                       (F2)
  ├ Announcement
  ├ Hero slide
  ├ Banner promo
  ├ Highlight
  ├ Halaman /bio
  └ Link kampanye
Promosi                         (F2)
Pesanan                         (F3)
  ├ Inbox
  ├ Batch
  └ Pelanggan
Konten                          (F2)
  ├ FAQ
  └ Halaman statis
Pengaturan
  ├ Toko dan kontak
  ├ Sosial
  ├ Pembayaran               (F3)
  ├ Template pesan
  └ Tim dan peran            (F4)
Audit log                       (F3)
```

Header admin: pencarian global (produk, pesanan), tombol "Lihat situs", dan avatar (keluar). Item yang belum tersedia di fase berjalan **disembunyikan**, tidak ditampilkan kosong.

## 5. Dashboard

**F1 (dasar):** jumlah produk per status (available, draft, sold out, hidden), 5 produk terakhir diubah, pintasan "Tambah cepat", dan peringatan data (produk tanpa foto, tanpa kategori, harga janggal).

**F2 (penuh):**
| Widget | Isi |
|---|---|
| Klik WhatsApp | Total 7 dan 30 hari, per kanal (IG, TikTok, bio, langsung, lainnya) |
| Produk paling diminati | 10 teratas berdasarkan `product_view` dan `wa_click` |
| Kampanye aktif | Modul yang sedang tayang dan yang akan tayang |
| Kesehatan katalog | Produk tanpa foto, tanpa harga e-commerce, tanpa kategori, lama tidak diperbarui |
| Link kampanye | Klik per link UTM |
| Batch | Batch aktif, sisa waktu, jumlah pesanan |

**F3 menambah:** pesanan menunggu tindakan (baru, perlu konfirmasi stok, menunggu bayar, bukti bayar perlu verifikasi, siap serah terima).

Semua angka dari `daily_stats`, bukan dari `events` mentah. Semua widget punya keadaan kosong yang ramah ("Belum ada data. Bagikan link bio untuk mulai.").

---

## 6. Produk

### 6.1 Daftar produk (`/admin/produk`)
- **Tabel desktop**, **kartu mobile**. Kolom: foto kecil, nama, merek, kategori, harga jual, hemat, status, diperbarui.
- **Pencarian** (nama, merek, ID lama) dan **filter**: status, merek, kategori, tag, "tanpa foto", "tanpa harga e-commerce", "dijadwalkan", "diubah < 7 hari".
- **Urutan:** diperbarui, nama, harga, hemat, tanggal terbit.
- **Pilih baris** (kotak centang, pilih semua di halaman, pilih semua hasil filter) untuk **aksi massal** (6.4).
- **Edit cepat di tempat:** klik harga atau status langsung di tabel untuk mengubah satu nilai, simpan dengan Enter.
- **Paginasi** 50 per halaman. Total jumlah ditampilkan.
- **Tampilan tersimpan:** filter bisa disimpan sebagai tampilan ("Perlu foto", "Habis minggu ini") per admin.

### 6.2 Tambah cepat (`/admin/produk/baru`) — alur utama dari HP
Dirancang untuk dipakai berdiri di toko, satu tangan.

1. **Foto dulu.** Tombol besar "Ambil foto" membuka kamera. Bisa tambah beberapa foto. Foto pertama jadi cover.
2. **Merek** (pilih dari daftar, ketik untuk mencari, "Tambah merek baru" langsung).
3. **Nama produk** dan **warna**.
4. **Harga toko** (label), **diskon toko** (persen atau harga akhir, salah satu), **fee**. Sistem menyarankan **harga jual**; bisa ditimpa.
5. **Harga e-commerce** (opsional) dan tautan sumbernya. Hasil: "Hemat N%" langsung terlihat.
6. **Kategori** (otomatis dari merek bila umum).
7. **Simpan sebagai draf** atau **Terbitkan**.

Aturan:
- Bidang wajib hanya: foto, merek, nama, harga toko, kategori, harga jual.
- Foto diunggah di latar belakang (kompres di klien). Antrean unggahan terlihat. Gagal bisa diulang tanpa mengisi ulang form.
- Draf tersimpan otomatis tiap beberapa detik di perangkat. Menutup tab tidak menghilangkan isian.
- **Duplikat produk:** dari daftar atau editor, "Duplikat" menyalin semua bidang kecuali foto dan slug. Cocok untuk warna lain.
- **Tambah lagi:** setelah simpan, tombol "Tambah produk berikutnya" mempertahankan merek dan kategori.

### 6.3 Editor produk (`/admin/produk/[id]`)
Bagian berurutan (satu kolom di mobile, dua kolom di desktop dengan pratinjau di kanan):

| Bagian | Isi |
|---|---|
| **Foto** | Unggah banyak (kamera atau galeri), seret untuk mengurutkan, hapus, ganti, atur teks alternatif. Foto pertama adalah cover. **Penanda ring:** ketuk foto lalu seret persegi panjang di atas label diskon, dengan pratinjau lingkaran, dan tulis **catatan tulisan tangan** (maks 40 karakter) |
| **Info dasar** | Merek, nama, warna, kategori, deskripsi, tag |
| **Harga** | Harga toko, harga setelah diskon toko, fee, harga jual (dengan saran), harga e-commerce + tautan + tanggal cek. Panel "Rincian harga" menampilkan persis tampilan publik |
| **Harga promo** | Harga promo, mulai, selesai. Pratinjau badge dan coret |
| **Ukuran** | Daftar ukuran dengan status (Ada, Terbatas, Habis). Tambah cepat dari preset (36–46, S–XL, One size). Stok angka dari F3 bila dipakai |
| **Status dan tayang** | Draft, Available, Sold out, Hidden, Archived. Tanggal terbit (jadwalkan). Badge manual. Unggulan |
| **Internal** | Tautan produk di toko, catatan admin. **Tidak pernah tampil di publik** |
| **Pratinjau** | Tab "Pratinjau" menampilkan halaman produk dan kartu persis seperti publik, mobile dan desktop |
| **Riwayat** | Perubahan terakhir (dari audit log) |

Validasi (Zod, sama di klien dan server):
- Harga bilangan bulat ≥ 0. `store_sale_price ≤ store_price`. `promo_price < selling_price`.
- Terbit butuh minimal satu foto, merek, kategori, harga jual.
- Peringatan (bukan blokir): harga jual lebih rendah dari harga toko + fee, hemat > 90%, foto kurang dari 800 px lebar, nama terlalu panjang.
- Slug dibuat otomatis, bisa diubah sebelum terbit. Setelah terbit, perubahan slug membuat pengalihan dari slug lama.

Tombol bawah (menempel di mobile): **Simpan draf**, **Simpan dan terbitkan**, menu `⋯` (Duplikat, Arsipkan, Lihat di situs).

### 6.4 Aksi massal
Tersedia setelah memilih baris:

| Aksi | Detail |
|---|---|
| Ubah status | Available, Draft, Hidden, Sold out, Archived |
| Tandai habis atau tersedia | Pintasan cepat |
| Ubah kategori atau merek | |
| Tambah atau hapus tag | |
| Ubah harga | Naik atau turun persen, atau tambah atau kurang rupiah. **Pratinjau perubahan** (harga lama → baru) sebelum diterapkan |
| Atur harga promo | Persen dari harga jual, dengan jadwal |
| Atur promo fee | Lewat promosi |
| Jadwalkan terbit | |
| Tambahkan ke koleksi | |
| Ekspor pilihan ke CSV | |

Semua aksi massal menampilkan ringkasan ("Mengubah 48 produk") dan **pratinjau**. Bisa dibatalkan 10 detik. Dicatat di audit log sebagai satu operasi.

### 6.5 Impor dan ekspor (`/admin/produk/impor`)
- **Impor Google Sheet (sekali):** alur penuh di [MIGRATION.md](./MIGRATION.md). Layar admin menampilkan laporan (dibuat, diperbarui, dilewati, foto gagal) dan unduh CSV baris bermasalah.
- **Impor CSV (update katalog massal):**
  1. Unduh **templat CSV** (kolom dan contoh).
  2. Isi dan unggah.
  3. **Mode uji (dry run):** sistem memvalidasi dan menampilkan "akan dibuat 12, diubah 30, error 2" dengan alasan per baris. Tidak menyimpan apa pun.
  4. Konfirmasi untuk menerapkan.
  - Kunci pencocokan: `legacy_id` atau `slug`. Baris tanpa kunci dianggap produk baru.
  - Foto lewat kolom `image_urls` (dipisah `|`), diunduh dan dikonversi di latar belakang.
- **Ekspor CSV:** seluruh katalog atau hasil filter. Kolom sama dengan templat, sehingga bisa diedit di Excel dan diimpor lagi.

Kolom CSV: `legacy_id, slug, brand, category, name, color, store_price, store_sale_price, fee, selling_price, ecommerce_price, ecommerce_url, status, published_at, tags, sizes, image_urls, description`.

### 6.6 Brand, kategori, tag
Daftar sederhana dengan tambah, ubah, urutkan (seret), dan sembunyikan. Brand: nama, logo, catatan tenant JPO, unggulan, deskripsi SEO. Kategori: nama, induk, sampul. Tag: nama dan jenis. Menghapus yang masih dipakai ditolak dengan pesan "Dipakai oleh N produk" dan tawaran memindahkan.

### 6.7 Koleksi (F2)
- **Manual:** pilih produk, urutkan dengan seret.
- **Pintar:** aturan (merek, kategori, tag, harga maksimum, hemat minimum, baru N hari). Pratinjau jumlah produk yang cocok.
- Judul, subjudul, sampul, jadwal tayang, SEO. Koleksi bisa jadi tujuan hero slide, banner, dan highlight.

---

## 7. Marketing (F2)

Semua modul memakai pola yang sama: **daftar → editor → pratinjau → jadwal**. Detail isi dan aturan tampil ada di [MARKETING.md](./MARKETING.md).

| Layar | Fungsi |
|---|---|
| Announcement | Bar atas: gaya (gelap, raspberry, butter, blush), teks, tautan, hitung mundur ke batch, bisa ditutup. Beberapa pesan bergulir |
| Hero slide | Pilih template (kolase, sorotan satu produk, teks saja). Unggah hingga 3 foto polaroid, tulis judul dan **kata yang dimiringkan**, catatan tulisan tangan, stiker diskon, tombol. Urutkan slide. Pratinjau desktop dan mobile |
| Banner promo | Hitung mundur, gratis fee, WhatsApp channel, atau kustom. Posisi di beranda |
| Highlight | Lingkaran gaya story: label, foto, tujuan, badge. Tombol "Tandai belum dilihat" menaikkan `version` |
| Halaman /bio | Tagline, tombol (judul, subjudul, foto, tujuan, warna), produk pilihan, hitung mundur. Pratinjau dalam bingkai in-app browser |
| Link kampanye | Pembuat link UTM: sumber, media, kampanye, tujuan, kode pendek. Salin, unduh QR, lihat klik |

Pola umum editor modul:
- Status: **Draf / Terjadwal / Tayang / Selesai** (otomatis dari tanggal).
- **Jadwal:** mulai dan selesai (zona WIB). Catatan: "Tampil maksimal 1 menit setelah waktu mulai".
- **Pratinjau** sama dengan tampilan publik. Tombol "Buka pratinjau di tab baru" memakai token pratinjau sementara.
- **Urutan** dengan seret.
- **Duplikat** modul untuk kampanye berikutnya.

## 8. Promosi (F2)

Layar daftar dan editor untuk aturan di tabel `promotions`:
- **Jenis:** potongan harga (persen atau rupiah), gratis fee, potongan fee (persen).
- **Syarat:** belanja minimum, cakupan (semua, merek, kategori, koleksi, produk tertentu).
- **Jadwal**, **prioritas**, **bisa digabung atau tidak**, **tampilkan banner**.
- **Pratinjau dampak:** "Mempengaruhi 38 produk. Contoh: Campus 00s Rp610.000 → Rp560.000".
- **Peringatan tabrakan:** dua promosi tumpang tindih pada produk yang sama.
- **Kode promo (F3):** buat kode, batas pemakaian, jadwal.

Harga promo per produk diatur di editor produk (6.3) atau lewat aksi massal (6.4). Aturan tampilnya dijelaskan di MARKETING.md.

## 9. Konten (F2)

- **FAQ:** pertanyaan, jawaban, kelompok, urutan, aktif.
- **Halaman statis:** judul, isi (editor markdown ringan dengan pratinjau), terbit, SEO. Awal: Cara kerja, Tentang, Syarat. F3 menambah Panduan ukuran dan Privasi.
- **Poin kepercayaan:** empat poin di strip kepercayaan beranda (di Pengaturan).

## 10. Pesanan (F3)

Spesifikasi lengkap di [ORDERS.md](./ORDERS.md). Ringkas untuk admin:
- **Inbox:** tab per status (Baru, Perlu cek stok, Menunggu bayar, Perlu verifikasi bayar, Siap, Selesai, Batal). Pencarian (nomor, nama, nomor WhatsApp). Filter batch.
- **Detail pesanan:** barang (snapshot), tombol konfirmasi per barang (Ada, Harga berubah, Tidak ada), total terkonfirmasi, riwayat, catatan, tombol **Kirim pesan WhatsApp** (templat terisi), pembayaran, pemenuhan.
- **Pembayaran:** catat pembayaran masuk, lihat bukti, verifikasi, catat sebagian, DP, refund, kredit.
- **Batch:** buat batch, atur waktu tutup, lihat pesanan per batch, tutup batch, daftar belanja gabungan (semua barang yang harus dibeli di JPO, dikelompokkan per tenant dan merek).
- **Pelanggan:** daftar, riwayat, catatan, persetujuan pemasaran.

## 11. Pengaturan

| Bagian | Isi | Fase |
|---|---|---|
| Toko dan kontak | Nama, alamat, tautan peta, jam, nomor WhatsApp, salam | F1 |
| Sosial | Handle Instagram dan TikTok, tautan WhatsApp channel. Kosong berarti ikon disembunyikan | F2 |
| Poin kepercayaan | Empat poin | F2 |
| SEO | Judul templat, deskripsi bawaan, gambar OG bawaan | F2 |
| Template pesan | Pesan WhatsApp (Titipan dan notifikasi status) dengan penjelasan variabel `{nama}`, `{nomor_order}`, `{total}`, `{tautan_status}` | F2 (Titipan), F3 (status) |
| Pembayaran | Rekening bank (bank, nomor, nama), gambar QRIS, batas waktu bayar (jam) | F3 |
| Pengiriman | Catatan serah terima, pilihan kurir | F3 |
| Tim dan peran | Undang, ubah peran, nonaktifkan | F4 |

Perubahan pengaturan tampil di situs dalam hitungan detik (`revalidateTag('settings')`).

## 12. Audit log (F3)

Tabel: waktu, siapa, aksi, objek, ringkasan perubahan. Klik untuk melihat **sebelum dan sesudah**. Filter: pengguna, objek, rentang waktu. Hanya `owner`. Tidak bisa diubah atau dihapus. Untuk produk, "Riwayat" di editor menampilkan potongan yang relevan.

## 13. Keadaan umum

| Keadaan | Perilaku |
|---|---|
| Memuat | Skeleton dengan ukuran akhir |
| Kosong | Teks ramah + tombol aksi utama ("Belum ada produk. Tambah yang pertama") |
| Error simpan | Pesan jelas, isian tidak hilang, tombol "Coba lagi" |
| Offline | Banner "Kamu offline." Isian draf tetap aman. Unggahan foto menunggu koneksi |
| Sesi habis | Masuk ulang, kembali ke halaman semula dengan isian utuh |
| Tidak berwenang | Layar "Kamu tidak punya akses ke halaman ini" dengan tombol kembali |
| Konflik edit | Bila dua admin mengubah produk yang sama: peringatan dan pilihan "Muat ulang" atau "Timpa" |

## 14. Aksesibilitas dan perangkat

- Navigasi keyboard penuh di desktop (Tab, pintasan `g p` ke Produk, `n` produk baru, `/` pencarian).
- Fokus terlihat, target sentuh ≥ 44 px, kontras sesuai DESIGN.md.
- Diuji di 375 px lebih dulu, lalu tablet dan desktop. Berfungsi di Chrome Android dan Safari iOS.
- Unggah foto memakai `<input type="file" accept="image/*" capture>` untuk kamera langsung.

## 15. Keamanan admin

Ringkas (lengkap di [SECURITY.md](./SECURITY.md)): magic link, hanya email di tabel `admins`, sesi `httpOnly`, cek peran di setiap server action, RLS sebagai lapis kedua, unggahan dibatasi tipe dan ukuran, audit log, tidak ada hapus permanen produk dan pesanan, rekening dan QRIS hanya terlihat untuk peran berwenang.

## 16. Kriteria selesai per fase

| Fase | Kriteria |
|---|---|
| **F1** | Login. Tambah cepat < 2 menit dari HP. Editor produk lengkap termasuk ring. Aksi massal dengan pratinjau. Impor Sheet dan CSV dengan dry run. Brand, kategori, tag. Perubahan tampil di publik < 1 menit |
| **F2** | Semua editor marketing dan promosi dengan pratinjau dan jadwal. Link UTM. Dashboard dengan klik per kanal. FAQ dan halaman statis. Pengaturan sosial dan template |
| **F3** | Inbox pesanan dan alur status. Konfirmasi stok per barang. Catat pembayaran. Batch dan daftar belanja. Audit log |
| **F4** | Undang admin dan peran `cashier`. Laporan penjualan |

## 17. Urutan rancangan di canvas

Sudah dirancang dan disetujui (lihat bagian 18). Urutan yang dipakai:
1. Kerangka admin (sidebar, bar bawah mobile, header) dan daftar produk.
2. Tambah cepat dan editor produk, termasuk alat penanda ring.
3. Aksi massal dan impor CSV.
4. Editor modul marketing dengan pratinjau.
5. Dashboard.
6. Inbox pesanan dan detail pesanan.

## 18. Rancangan visual (disetujui)

Canvas: https://claude.ai/artifact/1KagcKC5JYtJbXQBxsjKvC, board **A0–A11**. Semua produk, foto, dan harga dari katalog lama. Angka dashboard, nama pembeli, nomor rekening, dan handle adalah **contoh** dan diberi label di desain.

### 18.1 Konsep: "meja admin"
Meja kerja harian satu orang, bukan dashboard template. Dipinjam dari dunia jastip: **struk** untuk kartu batch (garis putus-putus sebagai perforasi, lubang di tepi), **nomor ala label** (1, 2, 3 miring raspberry) untuk bagian formulir, dan **lingkaran coretan** yang sama dengan di situs, hanya di alat penanda ring dan keadaan kosong. Tanpa dekorasi lain.

### 18.2 Kerangka
| Bagian | Ukuran dan gaya |
|---|---|
| Latar halaman | `bone`. Sidebar tanpa kotak di atasnya |
| Sidebar desktop | Lebar 248. Item pil tinggi 44, aktif `ink` teks putih. Sub-item tinggi 36, aktif `blush`. Lencana pesanan `rasp`. Kartu pengguna di bawah |
| Area utama | Kartu putih radius 36, padding 28/36. Bar atas: pencarian pil `bone` (lebar 420, pintasan `/`), tombol "Lihat situs", lonceng |
| Judul layar | Eyebrow 11 px kapital `rasp`, judul Cormorant 46 dengan satu kata miring |
| Kartu | Putih, garis `line`, radius 26, judul Cormorant 26 |
| Mobile | Bar atas 60, tab bawah 78 dengan lima tab (Dashboard, Produk, Pesanan, Marketing, Lainnya), tombol tambah mengambang 60 px `rasp`. Daftar produk berupa kartu, bukan tabel |

### 18.3 Sistem status (hanya token yang ada)
| Status | Gaya |
|---|---|
| Live | Putih, garis `ink`, titik `ink` |
| Draft | `butter`, ikon dokumen |
| Scheduled | `lav`, ikon jam |
| Sold out | `rasp-tint`, teks `rasp`, ikon silang |
| Hidden | `bone`, teks `muted`, ikon mata |
| Archived | Putih, garis putus-putus |
| Pesanan: Baru / Cek stok / Menunggu bayar / Verifikasi bayar / Siap / Selesai / Batal | `rasp` / `blush` / `butter` / `lav` / `ink` / garis / `bone` |

Tidak ada hijau atau merah baru. Warna tidak pernah satu-satunya penanda: selalu ada ikon dan teks.

### 18.4 Layar yang sudah dirancang
| Board | Layar | Bagian spesifikasi |
|---|---|---|
| A0 | Konsep, status, komponen khas, peta navigasi, cakupan | 18 |
| A1 | Dashboard: kartu batch (struk), klik WhatsApp, perlu tindakan, per kanal, paling diminati, kampanye, kesehatan katalog, aktivitas | 5 |
| A2 | Daftar produk: tab status, filter, tampilan tersimpan, bar aksi massal, edit cepat harga, paginasi | 6.1, 6.4 |
| A3 | Editor produk: foto, **alat penanda ring**, info dasar, harga dengan rincian, harga promo, ukuran, status, pratinjau langsung, daftar periksa terbit, riwayat | 6.3 |
| A4 | Tambah cepat di HP, empat langkah: foto, info, harga, simpan. Antrean unggah dengan keadaan selesai, memuat, gagal | 6.2 |
| A5 | Kerangka HP: dashboard, daftar produk dengan pilihan, menu Lainnya | 4 |
| A6 | Ubah harga massal dengan pratinjau dan batas aman, toast undo, impor CSV (unggah, dry run), laporan impor Sheet | 6.4, 6.5 |
| A7 | Hero slide: daftar slide, template, form, jadwal, pratinjau langsung | 7 |
| A8 | Announcement, banner, highlight, /bio, link kampanye (UTM, QR), siklus status | 7 |
| A9 | Promosi: daftar, editor, pratinjau dampak, tumpang tindih. Koleksi pintar dengan aturan dan pratinjau hasil | 6.7, 8 |
| A10 | Inbox pesanan, daftar belanja batch, detail pesanan dengan konfirmasi per barang, pembayaran, pesan WhatsApp templat | 10 |
| A11 | Login magic link, audit log dengan sebelum/sesudah, pembayaran, template pesan, offline, error simpan, konflik edit, tanpa akses, kosong, memuat | 11, 12, 13 |

### 18.5 Belum dirancang (pola sudah ada)
Pembuatan dan penutupan batch, daftar pelanggan (rancang bersama F3). Layout tablet 768.

Dirancang di canvas board **S5** dan **menunggu persetujuan pemilik** (belum disetujui, belum dibangun penuh): pengaturan toko dan sosial, FAQ, halaman statis dengan kunci tinjauan hukum, serta daftar brand, kategori, tag. Daftar brand, kategori, tag sudah dibangun di F1 tanpa rancangan, jadi S5.4 perlu ditinjau.

### 18.6 Catatan desain yang perlu diputuskan
- Warna status Archived dan Hidden cukup mirip. Jika membingungkan, Archived bisa disembunyikan dari filter bawaan.
- Daftar belanja batch di inbox bisa dipindah ke layar sendiri bila batch besar.

## 19. Status build F1

Dibangun: login magic link, dashboard kesehatan katalog, daftar produk (tab status, cari, urut, paginasi, **tampilan tersimpan**), aksi massal (status, harga dengan pratinjau dan undo), editor produk dengan penguncian optimis dan unggah foto, impor dan ekspor CSV, serta **brand, kategori, dan tag** (`/admin/katalog/{brand|kategori|tag}`).

Catatan penyimpangan:
- Brand, kategori, dan tag memakai pola daftar + panel geser tanpa rancangan khusus di canvas. Item yang masih dipakai produk tidak bisa dihapus (jumlah pemakai ditampilkan). Urutan manual (`sort_order`) dan logo/sampul belum ada di layar ini.
- Tampilan tersimpan: maksimal 12 per admin, menyimpan filter (cari, status, masalah, urut) tanpa halaman.
- Peran `cashier` belum punya akses ke layar ini (hanya `owner` dan `editor`).
- Semua aksi tulis divalidasi ulang di server dan memanggil `revalidateTag`. Di mode contoh, aksi tulis menjawab dengan pesan "Mode contoh" dan tidak menyimpan apa pun.
