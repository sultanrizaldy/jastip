# Marketing dan Promosi

> Status: **Draft v0.1**. Mulai **F2**.
> Dokumen terkait: [PRD](./PRD.md) domain G dan L · [DESIGN](./DESIGN.md) bagian 5 · [DATA_MODEL](./DATA_MODEL.md) bagian 5.4–5.6 · [ADMIN](./ADMIN.md) bagian 7–8 · [ANALYTICS](./ANALYTICS.md) · [CONTENT_GUIDE](./CONTENT_GUIDE.md)

## 1. Tujuan

Pemilik menjalankan marketing dan promosi **sendiri dari web**: announcement, hero, banner, highlight, `/bio`, link kampanye, harga promo, dan koleksi, tanpa developer. Setiap kampanye dari Instagram atau TikTok punya tempat mendarat, dan hasilnya terukur sampai klik WhatsApp (F2) dan pesanan (F3).

## 2. Aturan umum semua modul

| Aturan | Detail |
|---|---|
| **Status** | Draf, Terjadwal, Tayang, Selesai. Dihitung otomatis dari `is_active`, `starts_at`, `ends_at` |
| **Tampil bila** | `is_active` dan sekarang di antara `starts_at` dan `ends_at` (kosong berarti tanpa batas) |
| **Zona waktu** | Input dan tampilan WIB. Disimpan UTC |
| **Keterlambatan** | Perubahan jadwal tampil maksimal 1 menit setelah waktunya (`revalidate: 60`) |
| **Urutan** | `sort_order` menaik. Seri sama diurutkan dari yang terbaru |
| **Pratinjau** | Sama persis dengan publik, dengan token pratinjau sementara (berlaku 1 jam), tidak diindeks |
| **Duplikat** | Setiap modul bisa diduplikat untuk kampanye berikutnya |
| **Tujuan tautan** | Hanya dalam situs (`/koleksi/…`, `/produk/…`, `/katalog?…`), WhatsApp, atau URL `https`. Divalidasi |
| **Foto** | Dikompres dan dikonversi otomatis. Batas dan rasio di bagian 3 |
| **Tanpa HTML bebas** | Teks polos. Satu kata miring lewat bidang `accent_word`, bukan markup |
| **Konten contoh** | Sebelum akun asli diisi, handle tampil `@handle.kamu` dan dilabeli contoh |
| **Jujur** | Tidak ada klaim yang tidak bisa dibuktikan. Lihat CONTENT_GUIDE.md |

## 3. Modul

### 3.1 Announcement bar
Bar tipis di atas situs.

| Bidang | Batas |
|---|---|
| Gaya | `ink`, `rasp`, `butter`, `blush` |
| Teks | maks 90 karakter |
| Tautan (label, tujuan) | opsional, label maks 20 |
| Hitung mundur | opsional: ke tanggal tertentu atau ke penutupan batch aktif |
| Bisa ditutup | ya atau tidak. Bila ya, pilihan disimpan di `localStorage` dengan kunci `id + updated_at` (tampil lagi bila diubah) |
| Penempatan | `site` (seluruh situs) atau `bio` |

Aturan tampil:
- Maks **3** announcement tayang bersamaan. Lebih dari itu, 3 pertama menurut urutan.
- Lebih dari satu: bergulir tiap 6 detik ("1 / 3"), berhenti saat hover atau fokus, tanpa gerak bila reduced motion.
- Bila ada announcement hitung mundur dan batch sudah tutup, modul itu otomatis tidak tampil.
- Mobile: hanya satu baris, teks dipotong dengan elipsis bila terlalu panjang. Karena itu teks ≤ 60 karakter disarankan.

### 3.2 Hero slide
Panggung utama beranda. Tiga **template**:

| Template | Isi | Cocok untuk |
|---|---|---|
| **A · Kolase kampanye** | Judul, kolase 1–3 foto polaroid miring dengan ring dan catatan tulisan tangan, stiker diskon | Kampanye diskon besar, koleksi |
| **B · Sorotan produk** | Satu produk: foto besar, nama, harga, hemat, tombol | Produk unggulan |
| **C · Teks saja** | Judul dan penjelasan tanpa foto | Info batch, libur admin, pengumuman |

| Bidang | Batas |
|---|---|
| Eyebrow | maks 24 karakter |
| Judul | maks 40 karakter. **Satu kata miring** dipilih di `accent_word` |
| Isi | maks 140 karakter |
| Tombol utama (label, tujuan) | label maks 22 |
| Label tab | maks 12 ("Sale", "New") |
| Latar | `blush`, `lav`, `butter`, `ink` |
| Foto (template A) | 1–3, rasio 3:4, lebar ≥ 1200 px. Rotasi per foto (−8° sampai 8°) |
| Ring | per foto: persegi penanda (lihat 3.9). Bila kosong, ring tidak tampil |
| Catatan tulisan tangan | maks 40 karakter |
| Stiker | teks melingkar (maks 18 karakter) dan angka besar (maks 4) |
| Produk (template B) | dipilih dari katalog. Harga dan hemat otomatis dari data produk, bukan diketik |

Aturan tampil:
- Maks **5** slide tayang. Urutan menurut `sort_order`.
- Otomatis ganti tiap 6 detik, bar progres, panah, geser di mobile. Berhenti saat hover, fokus, atau pengguna menggeser. Tanpa auto-advance bila reduced motion.
- Satu slide: tanpa tab dan panah.
- Tanpa slide tayang: beranda memakai hero bawaan (template C dengan nama toko).
- Slide template B yang produknya `hidden`, `archived`, atau habis tidak tampil.
- Foto hero pertama dimuat dengan `priority`.

### 3.3 Banner promo
Sisipan di antara section beranda.

| Jenis | Isi |
|---|---|
| **Hitung mundur** | Judul, isi, tombol, hitung mundur ke batch aktif atau tanggal. Latar `rasp` |
| **Gratis fee** | Judul, syarat (dari promosi `fee_waiver`), tombol. Bisa terhubung ke promosi, sehingga syarat selalu sinkron |
| **WhatsApp channel** | Ajakan bergabung, tautan dari Pengaturan |
| **Kustom** | Judul, isi, foto polaroid, tombol, latar |

`slot` menentukan posisi (1 setelah New Arrivals, 2 setelah Best Savings, 3 setelah Fresh from the racks). Satu banner per slot. Bila beberapa jadwal bertabrakan, yang `sort_order` terkecil tampil.

### 3.4 Highlight (lingkaran gaya story)
Pintasan visual di bawah hero (di mobile di atas hero).

| Bidang | Batas |
|---|---|
| Label | maks 14 karakter |
| Foto | persegi, ≥ 300 px |
| Tujuan | koleksi, brand, kategori, atau URL dalam situs |
| Badge | opsional, maks 8 karakter ("−70%!") |
| Versi | naik saat admin menekan "Tandai belum dilihat" |

Aturan tampil:
- 6–10 lingkaran ideal. Maks 12. Bergeser horizontal bila melebihi lebar.
- Cincin **raspberry** = belum dilihat, **abu** = sudah dilihat. Status dilihat disimpan di `localStorage` per `id + version` (tanpa server, tanpa data pribadi).
- Dasar sorotan boleh otomatis dari koleksi: "New In" dari produk baru.

### 3.5 Halaman `/bio`
Tujuan link di bio Instagram dan TikTok. Satu kolom, ringan, tanpa menu penuh.

| Bagian | Isi |
|---|---|
| Kepala | Wordmark, tagline (Pengaturan), ikon IG, TikTok, WhatsApp |
| Pill batch | Hitung mundur batch (opsional) |
| Tombol | 3–6 tombol berfoto: judul (maks 28), subjudul (maks 36), foto, tujuan, gaya (`blush`, `rasp`, `ink`, `white`) |
| Pilihan admin | 2–4 produk yang dipilih manual |
| Catatan | Opsional, satu baris |

Aturan:
- Dimuat < 1,5 dtk di 4G. Hanya foto kecil. Tanpa pustaka tambahan.
- Tanpa menu, tanpa announcement pop-up, tanpa banner yang menutup layar.
- Dirancang untuk **in-app browser** Instagram dan TikTok. Semua tombol adalah tautan biasa. Tautan WhatsApp memakai `https://wa.me/…`.
- Setiap klik tombol dicatat sebagai event `bio_click` (anonim).
- UTM pada URL `/bio` disimpan di sesi dan diteruskan ke pesanan.

### 3.6 Link kampanye (UTM) dan QR
Pembuat tautan pendek: `https://{domain}/go/{kode}`.

| Bidang | Aturan |
|---|---|
| Nama | Untuk admin ("Story diskon Des") |
| Kode | Otomatis 6 karakter atau diatur. Unik. Huruf kecil dan angka |
| Tujuan | Halaman dalam situs |
| `utm_source` | `instagram`, `tiktok`, `whatsapp`, `other` (atau bebas) |
| `utm_medium` | `bio`, `story`, `reel`, `video`, `post`, `broadcast`, `ads` |
| `utm_campaign` | huruf kecil, angka, tanda hubung. Mis. `last-call-dec` |
| `utm_content` | opsional (variasi kreatif) |

- `/go/{kode}` menjawab redirect 302 ke tujuan dengan UTM terpasang, lalu mencatat event.
- **Salin tautan** dan **unduh QR** (PNG dan SVG) tersedia.
- Tabel link menampilkan klik 7 dan 30 hari.
- UTM juga bisa dipasang manual pada URL apa pun. Sistem membaca `utm_*` dan menyimpannya di sesi 30 menit.
- Konvensi penamaan ada di ANALYTICS.md.

### 3.7 Kartu share
Gambar otomatis dari data produk (lihat DESIGN.md 5.6).

| Format | Ukuran | Dipakai untuk |
|---|---|---|
| Story | 1080×1920 | Instagram Story, TikTok, Reels |
| Feed | 1080×1350 | Instagram feed |
| Link preview | 1200×630 | WhatsApp, X, Facebook (OG image) |

- Tersedia dari halaman produk (tombol Share) dan dari editor produk admin ("Unduh kartu share").
- Isi: foto, merek, nama, harga jual, hemat. **Tidak mencetak handle atau tanggal.**
- Bila produk tidak punya `ecommerce_price`, kartu tidak menampilkan hemat vs e-commerce, hanya diskon toko bila ada.
- Dirender di `/api/og/product/{slug}?format=story|feed|og`. Di-cache lama, dibersihkan saat produk berubah (tag `product:{id}`).
- Kartu untuk koleksi dan `/bio` memakai template OG bawaan dengan judulnya.

### 3.8 WhatsApp channel dan ikon sosial
- Tautan WhatsApp channel dan handle Instagram dan TikTok disimpan di Pengaturan.
- Tampil di: top bar desktop, footer, panel "Follow along" di beranda, halaman `/bio`, banner WhatsApp channel.
- Handle kosong berarti ikon dan tombolnya disembunyikan. Tidak ada tautan mati.
- Klik dicatat sebagai `follow_click` dengan `meta.platform`.

### 3.9 Penanda ring dan catatan tulisan tangan
Elemen khas brand (DESIGN.md bagian 3).
- Di editor foto: admin menyeret persegi di atas label diskon asli. Pratinjau lingkaran tampil seketika.
- Disimpan sebagai per mil (0–1000) dari lebar dan tinggi foto, sehingga tetap pas di semua ukuran.
- Catatan tulisan tangan opsional per foto, maks 40 karakter ("−70% langsung di toko JPO!").
- Ring dan catatan hanya tampil di halaman produk dan hero. Kartu produk kecil tidak menampilkannya.
- Bila foto diganti atau di-crop ulang, penanda dihapus dan admin diminta menandai lagi.

## 4. Promosi dan harga

### 4.1 Jenis
| Jenis | Cara kerja | Contoh |
|---|---|---|
| **Harga promo produk** | `promo_price` dengan jadwal di produk | Campus 00s Rp610.000 menjadi Rp560.000 selama 3 hari |
| **Potongan harga (promosi)** | Persen atau rupiah untuk cakupan tertentu | 10% untuk semua tas |
| **Gratis fee** | `fee_waiver` dengan belanja minimum | "Gratis fee di atas Rp1,5jt" |
| **Potongan fee** | `fee_percent_off` | Fee −50% |
| **Kode promo (F3)** | Kode yang dimasukkan di Titipan | `DESEMBER10` |
| **Bundle (F4)** | Potongan beli dua | |

### 4.2 Aturan harga efektif (satu sumber logika: `lib/pricing.ts` dan fungsi basis data)
Urutan dihitung server, hasil konsisten di kartu, halaman produk, Titipan, dan pesanan:

1. Mulai dari `selling_price`.
2. Bila `promo_price` aktif (dalam jadwal): harga efektif = `promo_price`.
3. Terapkan **promosi potongan harga** yang berlaku (prioritas terkecil dulu). Tanpa `stackable`, hanya satu yang berlaku (yang memberi harga terendah).
4. Terapkan **promo fee** pada total Titipan (bukan per produk), bila syarat belanja minimum terpenuhi.
5. Terapkan **kode promo** (F3) terakhir.
6. Harga tidak pernah di bawah 0. Bila hasil < harga toko setelah diskon, admin diberi peringatan saat menyimpan.

### 4.3 Tampilan
- Harga promo tampil sebagai harga utama. Harga sebelumnya (`selling_price`) dicoret (`muted`). Badge `−N%`.
- Hemat vs e-commerce dihitung dari **harga efektif**, bukan harga jual.
- Hitung mundur promo muncul di halaman produk bila promo berakhir dalam 48 jam.
- Promosi `show_banner` tampil di ringkasan Titipan ("Gratis fee di atas Rp1,5jt. Tambah Rp390.000 lagi").
- Promo yang berakhir hilang tanpa jejak. Tidak ada tampilan "promo berakhir" untuk produk yang sedang tayang biasa.
- Estimasi di Titipan selalu berlabel "Estimasi. Total final dikonfirmasi admin".

### 4.4 Peringatan untuk admin
- Dua promosi tumpang tindih pada produk yang sama.
- Harga promo lebih rendah dari harga toko setelah diskon + fee (jastip merugi).
- Promo berakhir sebelum mulai.
- Promo tanpa produk yang cocok.

## 5. Badge

### Otomatis
| Badge | Aturan |
|---|---|
| **New** | `published_at` dalam 14 hari terakhir |
| **−N%** | Diskon toko (dari `discount_pct`) atau promo aktif. Bila keduanya, tampilkan yang terbesar |
| **Save N%** | `save_pct` ada (harga e-commerce ada dan lebih tinggi) |
| **Last call** | Batch aktif ditutup < 24 jam |
| **Under 1.5jt** | Harga efektif < 1.500.000 (ambang bisa diatur) |
| **Sold out** | Status `sold_out` |

### Manual (di editor produk)
`Restock`, `Pre-order`, `Last call`, `New`, `Best seller` hanya bila didukung data. **Tidak ada badge klaim popularitas tanpa data**.

Prioritas bila ruang terbatas (kartu): `Sold out` > `−N%` > `New` > `Last call`. Maks 2 badge di foto kartu.

## 6. Koleksi sebagai kampanye
Koleksi (manual atau pintar) adalah tujuan utama kampanye: `/koleksi/{slug}`.
- Halaman koleksi: judul, subjudul, sampul, daftar produk, filter ringan, hitung mundur bila ada jadwal.
- Koleksi yang belum mulai atau sudah selesai mengembalikan 404 yang ramah, atau dialihkan ke `/katalog` (pilihan admin).
- Koleksi bisa mengambil dari tag kampanye (mis. `Mega Sale Des`).

## 7. Panduan meluncurkan kampanye (checklist untuk admin)

Contoh: "Last call batch 21 Des". Waktu ±15 menit.

| # | Langkah | Di mana |
|---|---|---|
| 1 | Pilih atau buat **batch** dan atur waktu tutup | Pesanan → Batch |
| 2 | Atur **harga promo** produk (atau aksi massal) dan promo fee | Produk / Promosi |
| 3 | Buat **koleksi** kampanye dan masukkan produknya | Koleksi |
| 4 | Buat **hero slide** (template A) menuju koleksi, tandai ring dan tulis catatan | Marketing → Hero |
| 5 | Buat **banner hitung mundur** ke batch | Marketing → Banner |
| 6 | Buat **announcement** dengan hitung mundur | Marketing → Announcement |
| 7 | Tambah **highlight** "Last call" | Marketing → Highlight |
| 8 | Perbarui tombol **/bio** | Marketing → /bio |
| 9 | Buat **link kampanye** untuk Story, bio, dan broadcast WhatsApp | Marketing → Link kampanye |
| 10 | Unduh **kartu share** produk unggulan, unggah ke Story dan TikTok | Produk → Kartu share |
| 11 | **Pratinjau** semuanya di mobile dan desktop | Tombol pratinjau |
| 12 | **Jadwalkan** mulai dan selesai | Semua modul |
| 13 | Setelah tayang, pantau **dashboard** (klik per kanal) | Dashboard |
| 14 | Setelah selesai, **duplikat** modul sebagai dasar kampanye berikutnya | Semua modul |

## 8. Ritme konten yang disarankan

| Frekuensi | Kegiatan |
|---|---|
| Setiap batch | Perbarui announcement, hitung mundur, `/bio`, dan highlight "New In" |
| Mingguan | Produk baru terbit, hero slide disegarkan, kartu share ke Story |
| Bulanan | Koleksi tematik, tinjau produk lama tanpa klik, perbarui harga e-commerce |
| Saat ada promo | Ikuti checklist bagian 7 |

## 9. SEO dan penemuan
- Setiap koleksi, brand, dan kategori punya judul dan deskripsi SEO (default dari templat, bisa diubah).
- Halaman produk memakai JSON-LD `Product` dengan harga efektif dan ketersediaan.
- `sitemap.xml` mencakup produk tayang, koleksi, brand, dan halaman statis. Halaman `/bio`, `/pesanan/*`, dan pratinjau `noindex`.
- Detail di [SEO.md](./SEO.md).

## 10. Pengukuran
Semua modul mencatat event anonim (`banner_click`, `bio_click`, `follow_click`, `share`, `wa_click`) dengan UTM. Dasbor menampilkan klik per kanal dan per kampanye. Definisi event, nama UTM, dan metrik ada di [ANALYTICS.md](./ANALYTICS.md).

## 11. Kriteria selesai F2
- Admin membuat kampanye lengkap (checklist bagian 7) tanpa developer dalam < 15 menit.
- Semua modul punya pratinjau, jadwal, dan duplikat.
- Perubahan jadwal tampil ≤ 1 menit setelah waktunya.
- Klik WhatsApp per kanal terlihat di dashboard.
- Aturan harga efektif diuji unit dan hasilnya sama di kartu, produk, dan Titipan.
