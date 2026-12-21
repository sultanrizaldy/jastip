# DESIGN — Jastip Premium v2

> Status: **Disetujui arahnya** (canvas I3–I7). Dokumen ini adalah sumber kebenaran untuk implementasi. Canvas adalah eksplorasi visual; kalau keduanya berbeda, dokumen ini yang dipakai.
> Dokumen terkait: [PRD](./PRD.md) · [ARCHITECTURE](./ARCHITECTURE.md) · [DATA_MODEL](./DATA_MODEL.md) · [ROADMAP](./ROADMAP.md) · [../CLAUDE.md](../CLAUDE.md)

Aturan utama dari pemilik proyek: desain tidak boleh generik dan tidak boleh terlihat seperti "AI slop". Semua keputusan di bawah berakar pada bisnis jastip: label diskon di rak JPO, harga dibandingkan e-commerce, dan catatan tulisan tangan admin.

---

## 1. Konsep

**"Editorial luxe, ditandai tangan."**

- **Rasa:** situs mode mewah ala Miu Miu. Foto besar mendominasi, navigasi tiga kolom dengan garis tipis, huruf kapital renggang untuk label, serif tinggi untuk judul.
- **Identitas:** coretan tangan di atas foto. Lingkaran digambar di sekeliling label diskon asli, catatan tulisan tangan, garis pena di bawah kata kunci, stiker diskon berputar. Ini yang membuat situs terasa seperti admin yang menandai barang untukmu, bukan template toko.
- **Lembut tapi tegas:** sudut membulat besar dan tombol pil, tetapi warna dan tipografi tetap dewasa. Cocok untuk remaja sampai ibu muda.
- **Wordmark tegas:** `JASTIP PREMIUM` huruf kapital, Hanken Grotesk 800, jarak huruf +.16em. Tanpa pita, tanpa ornamen.

### Yang dihindari (tidak boleh muncul)

- Pita, hati, bintang, doodle ilustrasi, maskot, atau font gemuk. Itu terlalu kekanakan.
- Gradien ungu-biru, kartu rounded seragam di mana-mana, hero tengah dengan dua tombol, emoji sebagai ikon.
- Klaim "foto asli", "difoto langsung", "candid", atau sejenisnya. Foto asli adalah standar kerja admin, bukan sesuatu yang perlu dipamerkan.
- Testimoni, angka, follower, atau klaim popularitas tanpa data asli. Konten contoh wajib diberi label "contoh".
- Inter, Space Grotesk, atau krem + serif + terakota sebagai pilihan default.

---

## 2. Token

Semua nilai dipakai lewat Tailwind v4 `@theme` di `src/app/globals.css`. Komponen tidak boleh menulis warna atau ukuran langsung.

```css
@theme {
  /* color */
  --color-ink: #151013;       --color-ink-soft: #3E3338;
  --color-muted: #5A4E54;     --color-subtle: #8A7C83;
  --color-bone: #F4F0ED;      --color-blush: #F4CFD8;
  --color-rasp: #C4185F;      --color-rasp-tint: #FBE3EC;
  --color-butter: #F3E27A;    --color-lav: #E3DAF2;
  --color-line: #E3D9DD;      --color-line-strong: #CFC5C9;
  /* type */
  --font-display: "Cormorant", serif;
  --font-sans: "Hanken Grotesk", sans-serif;
  --font-hand: "Reenie Beanie", cursive;
  /* shape */
  --radius-xs: 12px; --radius-sm: 16px; --radius-md: 22px;
  --radius-lg: 28px; --radius-xl: 36px; --radius-2xl: 44px;
  --radius-pill: 999px;
  /* motion */
  --ease-out: cubic-bezier(.25, 1, .5, 1);
  --ease-in-out: cubic-bezier(.65, 0, .35, 1);
  --ease-pop: cubic-bezier(.34, 1.56, .64, 1);
  --dur-instant: 100ms; --dur-fast: 160ms; --dur-base: 240ms;
  --dur-slow: 400ms;    --dur-hero: 600ms;
  /* layout */
  --container: 1440px; --gutter: 56px; --gutter-mobile: 16px;
  --tap: 44px;
}
```

### 2.1 Warna dan tugasnya

| Token | Hex | Dipakai untuk |
|---|---|---|
| `ink` | `#151013` | Teks utama, tombol utama, footer |
| `ink-soft` | `#3E3338` | Paragraf panjang |
| `muted` | `#5A4E54` | Label, keterangan, **harga coret** |
| `subtle` | `#8A7C83` | Dekoratif saja. Bukan untuk teks penting |
| `bone` | `#F4F0ED` | Permukaan netral, kartu, panel |
| `blush` | `#F4CFD8` | Hero, kartu promo, highlight lembut |
| `rasp` | `#C4185F` | Aksen: diskon, link penting, banner |
| `rasp-tint` | `#FBE3EC` | Teks pendukung di atas raspberry |
| `butter` | `#F3E27A` | Sorotan kecil: stiker, banner info |
| `lav` | `#E3DAF2` | Kartu promo, pratinjau WhatsApp |
| `line` / `line-strong` | `#E3D9DD` / `#CFC5C9` | Garis pemisah / garis input dan chip |
| `white` | `#FFFFFF` | Latar halaman, teks di atas gelap |

Tidak ada gradien dekoratif. Satu-satunya gradien yang boleh: lapisan gelap tipis di bawah foto supaya teks putih terbaca.

### 2.2 Kontras (rumus WCAG)

Teks biasa butuh 4,5:1, teks besar (24 px ke atas) butuh 3:1.

| Pasangan | Rasio | Hasil |
|---|---|---|
| ink / white | 18,8:1 | AA |
| ink / bone | 16,6:1 | AA |
| ink / blush | 13,2:1 | AA |
| ink / butter | 14,3:1 | AA |
| ink / lav | 14,0:1 | AA |
| white / rasp | 5,8:1 | AA |
| rasp / white | 5,8:1 | AA |
| rasp / bone | 5,1:1 | AA |
| rasp-tint / rasp | 4,7:1 | AA |
| muted / white | 7,9:1 | AA |
| rasp / blush | 4,1:1 | **Hanya teks besar** |
| subtle / white | 4,0:1 | **Hanya teks besar** |

Aturan turunan: harga coret wajib `muted`, bukan `subtle`. Teks raspberry di atas blush hanya untuk judul besar. Warna tidak pernah jadi satu-satunya penanda: diskon selalu berupa teks dan badge.

### 2.3 Tipografi

| Keluarga | Bobot | Tugas |
|---|---|---|
| Cormorant | 600, regular + italic | Judul, harga besar, nama produk. Angka **lining** (`font-variant-numeric: lining-nums`, kalau tidak "00s" terbaca "oos"). Satu kata miring berwarna aksen per judul |
| Hanken Grotesk | 400, 500, 600, 700, 800 | Teks isi, label, tombol, wordmark (800) |
| Reenie Beanie | 400 | Hanya catatan di atas foto dan angka di lingkaran diskon. Tidak untuk teks isi |

Muat lewat `next/font/google` dengan `display: "swap"` dan subset latin. Cormorant perlu varian regular dan italic.

| Tingkat | Font | Desktop (px / line-height) | Mobile | Dipakai untuk |
|---|---|---|---|---|
| display-xl | Cormorant 600 | 112 / .9 | 60 / .92 | Judul hero |
| display-l | Cormorant 600 | 96 / .9 | 60 / .92 | Nama produk di halaman produk |
| display-m | Cormorant 600 | 64 / 1 | 40 / 1 | Judul FAQ, harga produk |
| h2 | Cormorant 600 | 52 / 1 | 34 / 1 | Judul section |
| h3 | Cormorant 600 | 38 / 1 | 28 / 1 | Judul panel dan banner |
| h4 | Cormorant 600 | 30 / 1.02 | 24 / 1.05 | Nama produk di kartu |
| body-l | Hanken 400 | 18 / 1.6 | 16 / 1.6 | Paragraf pengantar |
| body | Hanken 400/600 | 15 / 1.6 | 14 / 1.6 | Teks isi |
| small | Hanken 400 | 13 / 1.5 | 12 / 1.5 | Keterangan, helper |
| label | Hanken 700 | 11 / 1, huruf kapital, +.14em | sama | Eyebrow, badge, tombol |
| hand | Reenie Beanie | 36–46 / .95 | 30 / .95 | Catatan tulisan tangan di foto |

### 2.4 Bentuk, grid, elevasi

- **Radius:** `xs` 12, `sm` 16, `md` 22, `lg` 28, `xl` 36, `2xl` 44, `pill` 999.
  Pil untuk semua tombol, chip, dan badge. 22 untuk foto produk dan ubin. 28 dan 36 untuk kartu dan panel. 44 untuk hero dan banner besar.
- **Spacing:** 4, 8, 12, 16, 20, 24, 32, 40, 56, 72, 96.
- **Breakpoint dan grid:**

| Nama | Lebar | Gutter | Kolom produk | Jarak antar section |
|---|---|---|---|---|
| Mobile | 390 | 16 | 2 | 56 |
| Tablet | 768 | 32 | 3 | 72 |
| Laptop | 1024 | 40 | 3, sidebar filter 240 | 72 |
| Desktop | 1440 | 56 | 4 sampai 5 | 96 |

- **Elevasi:** `flat` (garis 1 px `line` saja), `lift` (kartu saat hover), `float` (foto polaroid hero, bayangan `0 18px 40px rgba(80,20,50,.18)`), `sticky` (bar bawah mobile).
- **Fokus:** garis 2 px warna teks, jarak 3 px. Di atas latar gelap, putih. Tidak pernah dihapus.
- **Target sentuh:** minimal 44 × 44 px. Ikon boleh lebih kecil asal area tekan 44. Ikon bergaris 1,8 px, ujung bulat.

---

## 3. Elemen khas brand

Lima elemen ini yang membuat desain tidak generik. Pakai hemat: satu atau dua per layar.

1. **Ring (lingkaran coretan).** SVG ellipse tangan yang digambar di sekeliling label diskon asli pada foto. Garis putih 2,4–3,4 px di atas foto. Animasi `stroke-dashoffset` 700 ms.
   - Ring harus pas di label. Posisinya **data per foto**: admin menandai `x, y, lebar, tinggi` dalam persen di editor produk. Tanpa penandaan, ring tidak ditampilkan. Jangan menebak posisinya.
2. **Catatan tulisan tangan.** Reenie Beanie putih di atas foto, miring −5° sampai −8°, `text-shadow` tipis. Contoh: "−70% langsung di toko JPO!". Teks diisi admin.
3. **Garis pena.** Garis bergelombang di bawah kata kunci judul, warna raspberry.
4. **Stiker diskon.** Lingkaran butter, teks melingkar `UP TO 70% OFF •` (SVG `textPath`, berputar 14 dtk), angka besar di tengah.
5. **Foto polaroid miring.** Bingkai putih 6–8 px, radius 22–28, rotasi ±4–6°, bayangan `float`. Dipakai di kolase hero dan panel promo. Pasangan dua foto saling menumpuk dengan rotasi berlawanan.

Judul selalu satu kata miring berwarna: "Up to *70% off*", "Titip sebelum *batch* ditutup.", "Instagram dan TikTok, *di setiap titik.*"

---

## 4. Komponen

Setiap tombol dan kolom punya lima keadaan: default, hover, pressed, focus, disabled. Target sentuh ≥ 44 px.

### 4.1 Tombol
- **Primary:** latar `ink`, teks putih. **Outline:** latar putih, garis `ink`. **Accent:** latar `rasp`, teks putih. **On dark:** latar putih, teks `ink`.
- Semua pil, label huruf kapital (`label`), tinggi 56 / 52 / 44 (large / medium / small).
- Loading: teks "Sending…" dengan spinner, tombol tetap selebar semula.
- Tombol WhatsApp: ikon WhatsApp + "Send to admin via WhatsApp".
- Tombol ikon: lingkaran 44 px. Tautan teks: label dengan garis bawah 1 px.

### 4.2 Input dan kontrol
- Kolom teks: radius 16, tinggi 52, garis `line-strong`. Fokus: garis `ink` + ring fokus. Error: garis `rasp` + pesan di bawah ("Isi ukuran atau tulis 'tanya admin'").
- Pencarian dan sort berbentuk pil. Stepper pil (− / jumlah / +). Checkbox, radio, toggle. Rentang harga dengan dua pegangan.

### 4.3 Chip, tab, badge
- Chip filter: pil, off (garis) / on (`ink` penuh) / removable (dengan ×).
- Badge (label 11/700 huruf kapital, pil): **New** (`ink`), **−70%** (`rasp`), **Save 66%** (`rasp`), **Last call** (`butter`), **Restock** (garis), **Pre-order** (`lav`), **Sold out** (abu), **Under 1.5jt** (`blush`).
- Highlight circle: foto bulat dengan cincin `rasp` (belum dilihat) atau `line-strong` (sudah dilihat), nama di bawah. Gaya story Instagram.
- Notifikasi hitungan: lingkaran `rasp` 20 px.

### 4.4 Kartu
- **Product card:** foto 4:5 (radius 28), tombol hati kanan atas, quick-add (+) kanan bawah, badge diskon kiri atas. Di bawah foto: merek (label), nama (h4), warna, harga jual, harga e-commerce coret (`muted`), "Save 66% vs online" (`rasp`).
- **Sold out:** foto dipudarkan, badge Sold out, tombol quick-add diganti "Notify me".
- **Category tile:** foto penuh, nama kategori serif miring, jumlah barang.
- **Shop-all tile:** latar `blush`, panah dalam lingkaran, "Shop all" + jumlah.
- **Promo card:** blok warna, judul h3, tautan "Shop now", foto polaroid miring keluar dari tepi.
- **Savings card:** foto kecil + dua bar horizontal (Online vs Jastip), lebar bar Jastip = `harga_jual / harga_ecommerce`, badge "Save N%".
- **Step card:** nomor serif miring raspberry, judul, penjelasan, panah dalam lingkaran.

### 4.5 Feedback dan overlay
- Alert (info, warn, error, success): radius 22, ikon + judul + isi, tombol aksi opsional.
- Toast: pil gelap, teks + tombol "View" / "Retry". Muncul dengan naik 24 px sambil memudar. Posisi (bawah di mobile, kanan atas di desktop) dan lama tampil (sekitar 4 dtk) adalah rekomendasi, belum diputuskan di canvas.
- Tooltip: radius 12, latar `ink`. Dialog: radius 28, scrim `ink` 50%, tombol "Cancel" (outline) dan aksi (primary).

### 4.6 Navigasi
- **Announcement bar:** tinggi 44, radius 22 di dalam halaman atau penuh di atas. Varian: rotating (1 / 3), countdown, dismissible (×), info biasa.
- **Header desktop:** tiga kolom: menu (New In, Sale, Sneakers, Slippers, Bags, Brands) / wordmark / pencarian pil + hati + tombol "Titipan" dengan hitungan. Tinggi 84, garis bawah 1 px. "Sale" berwarna `rasp`.
- **Header mobile:** tinggi 60: menu / wordmark / tombol "Titipan".
- **Top bar desktop** (di atas header, tinggi 40, latar `ink`): info "98 items live · JPO Alam Sutera" / pesan promo / ikon IG, TikTok, "ID · IDR". Jumlah item dari database, bukan hardcode.
- **Breadcrumb:** Home / Sneakers / Adidas / Campus 00s. Item terakhir tebal.
- **Accordion:** judul serif, ikon +/− dalam lingkaran 28 px garis tipis. Dipakai di FAQ dan grup filter.
- **Mega menu:** kolom Shop, Brands, Price, dan kartu unggulan ("Up to 70% off" + Shop sale).

### 4.7 Harga dan promo
- **Price block:** harga jual (serif besar), harga e-commerce coret, "Save N% vs online". Tanpa pembanding: "20% off store price" (selisih label toko dengan harga setelah diskon toko).
- **Price breakdown:** E-commerce price (coret) / JPO store price / After store discount (−70% dari harga label) / Jastip fee / **You pay**.
- **Countdown:** empat kotak (Days, Hours, Min, Sec), angka serif 38 px, garis putih tipis di atas banner `rasp`.
- **Stiker:** lihat bagian 3.

### 4.8 Sosial
- Tombol pil dengan ikon + nama platform + handle, tema terang dan gelap.
- Ikon lingkaran 44 px: outline, atau solid `ink` untuk aksi utama. Hover: latar putih, ikon `ink`.
- Handle dari tabel `settings` (kolom `instagram_handle`, `tiktok_handle`). Kosong berarti ikon disembunyikan.

---

## 5. Halaman

### 5.1 Home (urutan section)

| # | Section | Tugas |
|---|---|---|
| 1 | Announcement bar | Pesan promo, countdown batch |
| 2 | Header | Navigasi, pencarian, Titipan |
| 3 | **Hero** | Kampanye utama (lihat bawah) |
| 4 | Highlight circles | Pintasan gaya story: New In, Sale, Sneakers, Crocs, Bags, Under 1.5jt, Adidas, C&K. Di mobile ditaruh di atas hero |
| 5 | Trust strip | Empat poin kepercayaan (Dari JPO, Cek stok dulu, Order via WA, Chat langsung admin) |
| 6 | New Arrivals | Rak produk terbaru, badge "New" |
| 7 | Countdown banner | "Titip sebelum *batch* ditutup." Latar `rasp` |
| 8 | Best Savings vs Online | Savings card, hanya produk yang punya harga e-commerce |
| 9 | Shop by Category / Brand | Ubin kategori dan merek |
| 10 | Fresh from the racks | Feed foto penuh 4 kolom, baris selang-seling turun 56 px |
| 11 | **Follow along** | Dua panel Instagram (`blush`) dan TikTok (`ink`) dengan dua foto polaroid |
| 12 | How it Works | Tiga step card: Pilih barang, Kirim ke admin, Bayar setelah stok pasti |
| 13 | FAQ + drop alerts | Accordion + ajakan gabung WhatsApp channel |
| 14 | Footer | Wordmark, kolom Shop / Help / Brands, baris Follow along, copyright |

**Hero (desktop 1440):** dua kolom. Kiri: eyebrow, judul display-xl dengan satu kata miring, paragraf, dua tombol, tab progres slide ("01 · Sale", "02 · New", "03 · Bags", "04 · Crocs"). Kanan: kolase foto polaroid miring dengan ring, catatan tulisan tangan, dan stiker diskon. Di bawah hero: tiga promo card.
**Template slide** (admin memilih): A kolase kampanye, B sorotan satu produk (nama, harga, hemat), C teks saja (info batch, libur admin).
**Mobile:** hero satu kolom, kolase di bawah judul, bar progres dan panah di bawahnya.

Footer desktop: kolom `1.4fr 1fr 1fr 1fr`, lalu baris "Follow along" dengan dua tombol sosial, lalu baris copyright. Footer mobile: terpusat, dua tombol sosial selebar layar (tinggi 48).

### 5.2 Katalog dan filter
- Judul kategori (display-m) + paragraf singkat, breadcrumb.
- Bar: "Showing 6 of 85" / chip aktif (removable) + "Clear all" / sort.
- **Desktop:** sidebar 240 px dengan grup accordion: Category, Brand (+ "Show 8 more"), Price (rentang), Discount (30%+, 50%+, 70%+), Color, Price check ("Has e-commerce comparison"). Grid 3 sampai 4 kolom.
- **Mobile:** tombol "Filter" membuka bottom sheet (radius atas 32, sama dengan sheet Titipan): grup yang sama, tombol "Reset" dan "Show N items" di bawah.
- Penomoran: "You've seen 6 of 85" + tombol "Load 12 more". Bukan infinite scroll supaya footer tetap terjangkau.
- Hitungan filter dan isi grid harus konsisten. Chip yang tidak cocok dengan isi grid tidak boleh tampil.

### 5.3 Halaman produk
- **Desktop:** dua kolom. Kiri (sticky): thumbnail vertikal 84 px + foto utama 4:5 radius 36, ring dan catatan tulisan tangan di atas foto, badge −N% dan Save N%, tombol hati. Kanan: merek (label) + chip kategori, nama display-l (satu kata miring), warna, harga display-m + harga e-commerce coret + badge, price breakdown, kolom "Size / note for admin", stepper + tombol "Add to Titipan" + hati, tombol outline "Ask admin about this item", tiga kartu kepercayaan, baris Share.
- **Mobile:** galeri geser, thumbnail horizontal, lalu urutan yang sama satu kolom. Tombol "Add to Titipan" menempel di bawah (sticky).
- **Baris Share:** WhatsApp, IG Story, TikTok, Copy link. IG Story dan TikTok membuka kartu share yang bisa disimpan sebagai gambar (web tidak bisa memposting langsung ke TikTok).
- **Tidak ada** bagian "Detail", "How ordering works", "Pay after stock confirmed", atau klaim foto asli di halaman produk.
- Di bawah: "You might also like" (4 kartu).

### 5.4 Titipan (keranjang)
Bukan checkout. Isinya dikirim sebagai pesan WhatsApp.
- **Desktop:** drawer kanan lebar 560 px, radius 36 di sisi kiri, scrim `ink` 55%. **Mobile:** bottom sheet setinggi layar dikurangi 56 px, radius atas 32, bisa diseret turun.
- Header: "Titipan (3)" + catatan "Belum ada pembayaran di website".
- Baris barang: foto kecil, merek, nama, warna, ukuran/catatan, stepper, harga, harga e-commerce coret, hapus.
- Ringkasan: "Estimated total (3 items)", "You save vs online" (hanya dari barang yang punya harga e-commerce), catatan "Estimasi. Total final dikonfirmasi admin setelah stok pasti."
- Pratinjau pesan WhatsApp (balon hijau), lalu tombol "Send to admin via WhatsApp", lalu "Keep browsing".
- Format pesan:
  ```
  Halo Jastip Premium, aku mau titip:
  1. Adidas Campus 00s (Green) · size 40 · 1x · Rp610.000
  2. ...
  Estimasi total: Rp3.510.000
  Tolong dicek stoknya ya.
  Source: tiktok / bio        ← hanya jika ada UTM
  ```
- Mobile punya tiga keadaan: kosong, berisi, siap kirim.

### 5.5 Halaman /bio
Tujuan link di bio Instagram dan TikTok. Satu kolom, tanpa menu penuh. Isi: wordmark, tagline, tiga ikon (IG, TikTok, WhatsApp), pill "Last call" + hitung mundur (opsional), empat tombol besar berfoto (radius 26, tinggi min. 84), dua produk "Pilihan admin". Isi diatur admin. Parameter `utm_source` dan `utm_medium` disimpan di sesi dan ikut ke pesan WhatsApp.

### 5.6 Kartu share (dibuat otomatis)
Dirender di server dengan `next/og` dari foto, nama, harga, dan hemat produk.
- **Story 9:16 (1080×1920):** foto 3:4 di atas, panel `ink` di bawah dengan merek, nama, harga, badge Save N%. Catatan tulisan tangan "link di bio ↑" di atas foto.
- **Feed 4:5 (1080×1350):** foto penuh dengan gradien bawah, nama dan harga di kiri bawah.
- **Link preview 1.91:1 (1200×630):** foto kiri, teks kanan, latar `bone`.
- Tidak mencetak handle atau tanggal di kartu.

### 5.7 Marketing Kit (modul yang diatur admin)
Setiap modul punya: isi, foto, tanggal mulai dan selesai, urutan.
1. **Announcement bar:** rotating, countdown, dismissible, info.
2. **Hero slide:** template A, B, C.
3. **Promo banner:** countdown, free admin fee, WhatsApp channel.
4. **Badge, stiker, catatan, highlight circle.**

### 5.8 State: loading, kosong, error
- **Loading:** skeleton dengan ukuran akhir (tanpa lompatan layout), kilau 1,4 dtk. Warna `#ECE4E8` / `#F8F5F6`.
- **Kosong:** pencarian tanpa hasil (tawarkan "Ask admin to find it" lewat WhatsApp), filter tanpa hasil, favorit kosong, kategori belum ada isi.
- **Error:** 404 (angka dengan ring), 500 (dengan kode referensi), offline (banner), foto gagal dimuat, validasi form, harga belum tersedia, harga berubah.
- **WhatsApp tidak terbuka:** layar dengan tombol salin pesan dan buka WhatsApp Web. Ini jaring pengaman untuk alur terpenting, terutama di in-app browser Instagram dan TikTok.
- **Produk:** sold out (tombol "Notify me"), tanpa harga e-commerce, promo berakhir, barang disembunyikan admin.

---

## 6. Gerak

CSS dulu. Hanya animasi `transform`, `opacity`, `clip-path`, `stroke-dashoffset`, dan `grid-template-rows`. Tanpa GSAP atau Framer Motion supaya JS awal < 150 KB gz.

| Gerak | Pemicu | Properti | Durasi | Easing | Reduced motion |
|---|---|---|---|---|---|
| Hero slide | Otomatis 6 dtk, panah, geser | opacity, translateX, rotate foto | 600 ms | out | Pindah instan, tanpa auto-advance |
| Ring draw-on | Foto hero masuk layar | stroke-dashoffset | 700 ms (+200 ms) | out | Ring langsung penuh |
| Handwriting reveal | Setelah ring | clip-path inset | 500 ms | out | Teks langsung tampil |
| Pen underline | Judul masuk layar | stroke-dashoffset | 500 ms | out | Garis langsung tampil |
| Scroll reveal | Elemen masuk layar, sekali | opacity, translateY(24px) | 400 ms, stagger 60 | out | Hanya muncul |
| Card hover | Pointer hover | transform (naik 4 px), shadow, foto scale 1,05 | 240 ms / 600 ms foto | out | Hanya ring fokus |
| Add to Titipan | Klik tombol | scale, rotasi ikon, badge scale | 100 + 320 ms | pop | Ikon berganti tanpa membal |
| Save heart | Klik hati | scale, opacity fill | 320 ms | pop | Fill langsung berganti |
| Drawer / sheet | Buka dan tutup Titipan | translate, scrim opacity | 360 ms / 240 ms | out / in-out | Fade 160 ms |
| Accordion / filter | Klik header | grid-template-rows 0fr→1fr | 240 ms | out | Buka langsung |
| Countdown tick | Tiap detik | translateY, opacity | 200 ms | out | Angka berganti tanpa gerak |
| Marquee | Selalu | translateX | 14 dtk | linear | Berhenti |
| Sticker rotate | Selalu | rotate teks melingkar | 14 dtk | linear | Berhenti |
| Shared element | Buka halaman produk | view-transition foto | 400 ms | in-out | Cross-fade 160 ms |
| Skeleton shimmer | Saat memuat | background-position | 1,4 dtk | linear | Warna datar |

**Status implementasi (F1):**

| Gerak | Status |
|---|---|
| Ring draw-on, handwriting, pen underline, scroll reveal, card hover, accordion, marquee, sticker, skeleton | ✔ ada sejak komponen dasar |
| Add to Titipan | ✔ tombol berubah jadi "Added" dengan pop, badge header pop, toast naik di atas bar beli mobile |
| Save heart | ✔ pop 320 ms (perbaikan: sebelumnya animasi pop tertutup oleh kelas yang salah bagi pengguna tanpa reduced motion) |
| Drawer / sheet / dialog | ✔ masuk 360 ms, **keluar 240 ms** (baru), reduced motion memudar 160 ms |
| Toast | ✔ masuk dan **memudar keluar** (baru) |
| Shared element foto produk | ✔ morph 400 ms dari kartu katalog ke halaman produk lewat `<ViewTransition>`; kartu di beranda dan "produk serupa" belum dinamai (nama ganda membatalkan transisi) |
| Hero slide, countdown tick | F2 (belum ada modulnya) |

Sentuhan: tanpa kilat biru dan tanpa jeda 300 ms (`touch-action: manipulation`), `scrollbar-gutter: stable`, `scroll-padding-top` untuk header sticky.

Aturan implementasi:
- Respons ke sentuhan dalam 100 ms. Gerak panjang hanya untuk hero dan drawer.
- "Dipicu saat terlihat": `IntersectionObserver` menambah class `.in` sekali. `animation-timeline: view()` hanya sebagai peningkatan.
- Marquee dan stiker berhenti saat hover dan fokus.
- Perpindahan halaman memakai View Transitions API untuk foto produk, dengan fallback tanpa animasi di browser yang belum mendukung.
- Setiap alur diuji Playwright dengan `reducedMotion: "reduce"`. Lighthouse mobile tetap ≥ 90.

---

## 7. Bahasa dan salinan

- Dokumen dan penjelasan: Bahasa Indonesia santai ("kamu").
- **Label UI komersial boleh Inggris** karena padanan Indonesia terasa aneh: Shop, New In, Sale, Sneakers, Add to Titipan, Save 66% vs online, Last call, Send my order, View all, Load more, Follow along.
- Penjelasan, bantuan, dan pesan error dalam Indonesia: "Estimasi. Total final dikonfirmasi admin setelah stok pasti."
- "Titipan" tetap Indonesia (nama keranjang).
- **Harga:** integer rupiah, tampil `Rp610.000` (titik ribuan). Bentuk pendek hanya untuk label rentang: `Rp1,5jt`. Format hanya lewat `lib/format.ts`.
- **Hemat:** `round((1 − harga_jual / harga_ecommerce) × 100)`. Contoh Campus 00s: 610.000 / 1.800.000 → **66%**. Hanya tampil jika harga e-commerce ada. Selain itu tampilkan "N% off store price".
- Tidak ada klaim yang tidak bisa dibuktikan: tanpa jumlah follower, tanpa "paling laris", tanpa testimoni.

---

## 8. Aksesibilitas

- Kontras sesuai tabel 2.2. Harga coret `muted`.
- Fokus terlihat di semua elemen interaktif. Target sentuh ≥ 44 px.
- `prefers-reduced-motion` ditangani per gerakan (tabel 6).
- Foto produk: `next/image` dengan `sizes` benar dan `alt` bermakna: `"{merek} {nama} {warna}"`. Ring dan catatan tulisan tangan dekoratif (`aria-hidden`), informasinya tetap ada sebagai teks badge.
- Tombol hati: `aria-pressed` dan label "Save {nama}". Ikon sosial: `aria-label` "Instagram" / "TikTok".
- Urutan baca mengikuti urutan visual. Warna bukan satu-satunya penanda.
- Uji di 375 px lebih dulu, lalu desktop.

---

## 9. Pemetaan ke data

Desain ini mengandaikan data yang **belum ada** di Google Sheet lama. Tambahkan lewat migrasi dan perbarui [DATA_MODEL](./DATA_MODEL.md).

| Kebutuhan desain | Data | Catatan |
|---|---|---|
| Nama, merek, warna, kategori, harga label, diskon, fee, harga jual, harga e-commerce | Sudah ada | Harga e-commerce hanya di sebagian kecil produk |
| Banyak foto per produk | Tabel `product_images` | Lama: satu foto per produk. Galeri baru butuh banyak |
| Ukuran | Kolom ukuran atau catatan bebas | Belum ada. Sementara: kolom "Size / note for admin" |
| Status stok (sold out, restock) | Kolom `stock_status` | Belum ada |
| Badge "New" | Kolom `arrived_at` | Belum ada. Contoh di canvas hanya demonstrasi |
| Koleksi dan tag (Under 1.5jt, Bag Edit) | `collections`, `product_tags` | Bisa dihitung sebagian (rentang harga) |
| Ring pada foto hero dan produk | `image_annotations` (x, y, w, h dalam %) | Admin menandai. Tanpa data ini ring tidak tampil |
| Catatan tulisan tangan | Teks bebas per slide atau foto | Diisi admin |
| Batch dan countdown | Tabel `batches` (nama, tutup pada) | Belum ada |
| Modul marketing | `marketing_modules` (jenis, isi, mulai, selesai, urutan) | Dibaca Home dan /bio |
| Handle sosial, nomor WhatsApp | Tabel `settings` | Handle asli belum diberikan pemilik. Sampai ada, tampil `@handle.kamu` berlabel contoh |
| Ulasan pembeli | — | **Belum ada data. Jangan ditampilkan** |

---

## 10. Catatan implementasi

- **Font:** `next/font/google` untuk ketiganya. Reenie Beanie hanya dimuat di halaman yang memakai catatan tulisan tangan.
- **Ring dan garis pena:** SVG path inline dengan `pathLength="1"` supaya `stroke-dasharray: 1` dan `stroke-dashoffset` mudah dianimasikan. Komponen `Ring` menerima `{x, y, w, h}` dalam persen.
- **Stiker:** SVG `textPath` pada lingkaran, rotasi CSS.
- **Kartu share:** `next/og` (Satori) mendukung subset CSS dan font TTF/OTF/WOFF. Cormorant italic dan regular perlu file terpisah dan flexbox saja, jadi layout kartu harus disesuaikan dari mockup.
- **Shared element:** View Transitions API (`view-transition-name` pada foto kartu dan galeri). Fallback tanpa animasi.
- **Server dulu:** Server Component secara default. `"use client"` hanya untuk filter sheet, galeri, wishlist, Titipan, hitung mundur, dan animasi dipicu-terlihat.
- **Titipan:** Zustand, disimpan di `localStorage`. Pesan WhatsApp dibuat di klien dari isi Titipan, dibuka lewat `https://wa.me/{NEXT_PUBLIC_WA_NUMBER}?text=...`.
- **Cache:** setiap mutasi admin memanggil `revalidateTag` (`products`, `marketing`, `settings`).
- **Anggaran:** JS awal < 150 KB gz. Tanpa pustaka animasi, tanpa tracker pihak ketiga.

---

## 11. Cakupan desain

| Sudah didesain | Belum (urutan prioritas) |
|---|---|
| Home (desktop, mobile), Marketing Kit, Mega menu | **P1:** search overlay dan hasil, Saved / Wishlist, landing kampanye / koleksi, pengecekan aksesibilitas |
| Katalog + filter, halaman produk, Titipan | **Admin: disetujui** (board A0–A11, lihat [ADMIN.md](./ADMIN.md) bagian 18) |
| Sosial: top bar, footer, Follow along, Share, /bio, kartu share | **P2:** halaman brand, How it works / FAQ / Contact, layout tablet 768, layar admin sederhana (brand, kategori, tag, FAQ, halaman statis, batch, pelanggan, pengaturan toko) |
| State: loading, kosong, error, produk | **Nanti:** pedoman foto (rasio 4:5, lebar min. 1200 px), panduan salinan, analitik |
| Token, komponen, gerak | |
| Admin (disetujui): dashboard, produk, editor + ring, tambah cepat HP, aksi massal, impor, marketing, promosi, koleksi, pesanan, login, keadaan | |

Layar yang belum didesain **tidak boleh dibangun dengan gaya sendiri**. Rancang dulu di canvas, minta persetujuan pemilik, baru bangun.

---

## 12. Referensi canvas

Eksplorasi visual: https://claude.ai/artifact/1KagcKC5JYtJbXQBxsjKvC. Board: I3 (home, marketing kit, mega menu), I4 (produk, Titipan, katalog, filter), I5 (token, gerak), I6 (komponen, state), I7 (sosial), A0–A11 (admin), dan peta cakupan. Semua produk, foto, dan harga di sana dari katalog lama. Countdown batch, "Last call", ukuran, badge "New", dan handle sosial adalah **contoh**.
