# DESIGN — Sistem Desain Jastip Premium v2

> Status: **Usulan** — arah: *modern & playful*, mobile-first, target audiens 18–30 dari IG/TikTok.
> Nilai di bawah adalah titik awal. Finalisasi setelah moodboard dipilih (lihat §10).

## 1. Prinsip

1. **Foto adalah bintangnya.** UI menyingkir, produk yang tampil.
2. **Satu jempol.** Semua aksi utama terjangkau di bawah layar HP.
3. **Playful, bukan berisik.** Warna berani dipakai hemat, di momen yang penting (CTA, badge, hover).
4. **Cepat terasa cepat.** Skeleton, transisi pendek, tanpa layout shift.
5. **Percaya.** Harga akhir jelas, status stok jujur, admin mudah dihubungi.

## 2. Tone suara

Santai, hangat, pakai "kamu" dan "kami". Singkat. Contoh:
- CTA: "Titip sekarang", "Tanya admin dulu"
- Habis: "Lagi kosong, mau kami kabari kalau restock?"
- Kosong: "Belum ada yang cocok. Coba filter lain, atau titip barang incaranmu."

## 3. Warna (usulan palet "Pop Outlet")

Token ditulis sebagai CSS variables, light mode dulu. Dark mode ditunda.

| Token | Nilai | Pemakaian |
|---|---|---|
| `--bg` | `#FFF8F0` | latar halaman (krem hangat) |
| `--surface` | `#FFFFFF` | kartu, sheet |
| `--ink` | `#17141F` | teks utama (kontras 15:1 di atas `--bg`) |
| `--ink-soft` | `#5B566A` | teks sekunder |
| `--line` | `#E9E1D6` | garis, border |
| `--brand` | `#FF4F7B` | CTA utama, aksen (pink-koral) |
| `--brand-ink` | `#FFFFFF` | teks di atas brand (cek kontras per ukuran) |
| `--pop-1` | `#FFD23F` | badge baru, highlight |
| `--pop-2` | `#7B61FF` | tautan, state fokus |
| `--pop-3` | `#2EC4A6` | badge tersedia |
| `--danger` | `#D92D20` | habis, error |

Aturan: maksimal satu warna pop dominan per layar. Teks `--brand-ink` di atas `--brand` hanya untuk teks tebal ≥ 16 px sampai kontras diverifikasi ≥ 4,5:1, kalau tidak gelapkan `--brand`.

## 4. Tipografi

| Peran | Font | Catatan |
|---|---|---|
| Display | **Bricolage Grotesque** (variable) | judul, harga besar, karakter playful |
| Body/UI | **Inter** atau **Geist** | keterbacaan di ukuran kecil |

Pakai `next/font` (self-host, tanpa request ke Google). Skala fluid dengan `clamp()`:

| Token | Ukuran |
|---|---|
| `display` | clamp(2.25rem, 6vw, 4.5rem) |
| `h1` | clamp(1.75rem, 4vw, 3rem) |
| `h2` | clamp(1.375rem, 3vw, 2rem) |
| `body` | 1rem / 1.55 |
| `small` | 0.875rem |
| `micro` | 0.75rem (hanya label non-esensial) |

## 5. Bentuk, jarak, elevasi

- Grid jarak 4 px. Skala: 4, 8, 12, 16, 24, 32, 48, 64, 96.
- Radius: `sm 8`, `md 16`, `lg 24`, `pill 999`. Kartu produk `lg`, tombol `pill`.
- Elevasi lembut, bukan bayangan keras: `0 1px 2px rgb(23 20 31 / .06), 0 8px 24px rgb(23 20 31 / .06)`.
- Sticker-style: badge sedikit miring (−2°) dengan border `--ink` 1.5 px untuk kesan playful. Dipakai hemat.

## 6. Layout dan navigasi

- **Mobile (default):** header ringkas (logo, search, wishlist). **Bottom bar** 4 item: Beranda, Katalog, Wishlist, WhatsApp.
- **Tablet/desktop:** header penuh dengan navigasi, grid katalog 3–5 kolom.
- Grid katalog mobile 2 kolom, kartu dengan rasio foto 4:5.
- Filter di mobile berupa **bottom sheet** dengan chip cepat (kategori, brand populer) di atas grid, bukan sidebar.
- Halaman produk mobile: galeri geser penuh lebar, **CTA lengket di bawah** ("Titip via WhatsApp" + hati wishlist).

## 7. Komponen inti

| Komponen | Perilaku |
|---|---|
| `ProductCard` | foto 4:5 dengan blur placeholder, brand, nama (2 baris), harga, badge status, hati wishlist. Seluruh kartu adalah tautan |
| `Badge` | Baru, Habis, Terakhir, Hemat X% |
| `FilterSheet` | bottom sheet di mobile, popover di desktop, jumlah hasil real-time, tombol "Reset" |
| `Gallery` | swipe, pinch-zoom, thumbnail strip di desktop, indikator titik di mobile |
| `SizePicker` | chip, yang habis dicoret dan tidak bisa dipilih |
| `WhatsAppButton` | state: normal, ukuran belum dipilih (memandu), sedang membuka |
| `StickyCTA` | muncul di bawah pada halaman produk, menghormati safe-area iOS |
| `Skeleton` | sama persis dimensinya dengan konten asli |
| `Toast` | konfirmasi wishlist, error jaringan |
| `EmptyState` | ilustrasi ringan + aksi |

## 8. Gerak

- Durasi: 120 ms (mikro), 220 ms (sheet, galeri), 400 ms (hero). Easing `cubic-bezier(.2,.8,.2,1)`.
- Momen "playful": hati wishlist memantul, kartu sedikit terangkat saat hover/tap, badge muncul dengan pop kecil.
- Hanya animasikan `transform` dan `opacity`.
- `prefers-reduced-motion`: matikan semua kecuali perubahan fokus dan opasitas.

## 9. Aksesibilitas

- Kontras teks ≥ 4,5:1, elemen UI ≥ 3:1.
- Target sentuh ≥ 44×44 px.
- Fokus terlihat: ring 3 px `--pop-2` dengan offset 2 px.
- Semua gambar punya `alt` bermakna (brand + nama + warna).
- Bottom sheet dan dialog memerangkap fokus, bisa ditutup dengan Esc, mengembalikan fokus ke pemicu.
- Status tidak hanya lewat warna (badge selalu bertuliskan).

## 10. Opsi moodboard alternatif (pilih sebelum finalisasi)

| Opsi | Palet | Font display | Rasa |
|---|---|---|---|
| **A. Pop Outlet** (usulan di atas) | krem, pink-koral, kuning, ungu | Bricolage Grotesque | ceria, sticker, TikTok-friendly |
| **B. Mint Fresh** | putih, hijau mint `#B8F2D8`, hitam, aksen oranye `#FF7A3D` | Space Grotesk | segar, bersih, sedikit tech |
| **C. Y2K Soft** | lavender `#E8DEFF`, biru es `#CFE8FF`, hitam, aksen magenta `#E4007C` | Unbounded | nostalgia, glossy, berani |

## 11. Aset yang dibutuhkan

Logo (wordmark + ikon), favicon, set ilustrasi empty state (3–4), template gambar OG, foto hero atau video pendek dari JPO (opsional).
