# Analytics dan Pelacakan

> Status: **Draft v0.1**. Event anonim mulai **F2**. Vercel Analytics sejak F1.
> Dokumen terkait: [PRD](./PRD.md) bagian 9 · [DATA_MODEL](./DATA_MODEL.md) bagian 5.6 · [MARKETING](./MARKETING.md) · [SECURITY](./SECURITY.md)

## 1. Prinsip

1. **Anonim.** Tanpa IP tersimpan, tanpa nomor WhatsApp, tanpa cookie pelacak, tanpa ID perangkat tetap.
2. **Ringan.** Tanpa skrip pihak ketiga di jalur kritis. Pencatatan memakai `sendBeacon`, gagal pun diam.
3. **Berguna.** Hanya mencatat yang dipakai untuk keputusan: dari kanal mana pembeli datang, produk apa yang diminati, apakah kampanye berhasil.
4. **Tidak mengganggu.** Gagal mencatat tidak boleh mempengaruhi pembeli.
5. **Tahu batasnya.** Ini bukan pengganti analitik iklan. Pixel iklan (Meta, TikTok) baru di F4 dengan persetujuan cookie.

## 2. Dua lapis

| Lapis | Alat | Isi | Fase |
|---|---|---|---|
| **Performa** | Vercel Analytics + Speed Insights | Web Vitals, kunjungan dasar | F1 |
| **Bisnis** | Event sendiri di tabel `events` | Klik WhatsApp, lihat produk, kanal, kampanye | F2 |

Tidak memakai GA atau PostHog di F1–F3. Bila nanti dibutuhkan, dipasang dengan persetujuan cookie (F4).

## 3. Event

| Event | Kapan | Bidang tambahan (`product_id`, `meta`) |
|---|---|---|
| `page_view` | Halaman publik dibuka | `path` |
| `product_view` | Halaman produk dibuka | `product_id` |
| `wa_click` | Tombol WhatsApp ditekan | `meta.kind`: `titipan`, `ask_admin`, `product`, `bio`, `banner`; `product_id` bila ada |
| `order_submit` (F3) | Pesanan berhasil dibuat | `meta.items` (jumlah), tanpa nilai uang per pembeli |
| `share` | Tombol Share dipakai | `meta.target`: `wa`, `ig_story`, `tiktok`, `copy` |
| `bio_click` | Tombol di `/bio` ditekan | `meta.link_id` |
| `banner_click` | Banner, hero, announcement, highlight | `meta.module`, `meta.id` |
| `follow_click` | Ikon atau tombol sosial | `meta.platform`: `instagram`, `tiktok`, `whatsapp_channel` |
| `search` | Pencarian dilakukan | `meta.q_len`, `meta.results` (bukan isi kata kunci bila mengandung data pribadi; kata kunci produk boleh) |

Bidang umum tiap event: `occurred_at`, `type`, `session_hash`, `source`, `medium`, `campaign`, `content`, `path`, `referrer_host`, `device`.

## 4. Sesi anonim
- `session_hash` = hash dari (IP + user agent + **garam harian**), dihitung di server. Tidak bisa dibalik dan **berubah tiap hari**, jadi tidak bisa melacak orang lintas hari.
- IP dan user agent tidak disimpan.
- Pembeli yang sama pada hari berbeda dihitung sebagai sesi berbeda. Ini disengaja.

## 5. UTM

### 5.1 Penangkapan
- Parameter `utm_source`, `utm_medium`, `utm_campaign`, `utm_content` dibaca saat halaman pertama dibuka.
- Disimpan di `sessionStorage` selama sesi (atau 30 menit tidak aktif), lalu ikut ke setiap event.
- Bila tidak ada UTM: `source` diturunkan dari `referrer_host` (`instagram.com` menjadi `instagram`, `tiktok.com` menjadi `tiktok`, `google` menjadi `google`, kosong menjadi `direct`). In-app browser sering menghapus referrer, jadi **link di bio sebaiknya selalu memakai link kampanye `/go/…`**.
- UTM ikut ke pesan WhatsApp sebagai baris `Source: {source} / {medium}` (opsional, dapat dimatikan di Pengaturan).

### 5.2 Konvensi nama
Huruf kecil, tanpa spasi, tanda hubung.

| Parameter | Nilai yang disarankan |
|---|---|
| `utm_source` | `instagram`, `tiktok`, `whatsapp`, `google`, `other` |
| `utm_medium` | `bio`, `story`, `reel`, `video`, `post`, `broadcast`, `ads`, `qr` |
| `utm_campaign` | `{nama}-{bulan}` mis. `last-call-dec`, `mega-sale-dec`, `new-in-week-51` |
| `utm_content` | variasi kreatif mis. `story-a`, `story-b` |

Contoh: bio Instagram → `https://{domain}/go/ig-bio` → `/bio?utm_source=instagram&utm_medium=bio&utm_campaign=evergreen`.

## 6. Pencatatan (teknis)

```
Klien: navigator.sendBeacon('/api/event', JSON)  // fallback fetch keepalive
Server (/api/event):
  1. Validasi Zod (tipe event diizinkan, panjang bidang dibatasi)
  2. Pembatasan laju per hash (mis. 120 event/menit)
  3. Buang bot sederhana (user agent, header)
  4. Hitung session_hash
  5. Insert events (service role)
  6. Jawab 204
```

- `path` dipotong tanpa query kecuali `utm_*` dan parameter filter yang aman.
- `search`: tidak menyimpan teks yang menyerupai nomor telepon atau email.
- Ukuran payload ≤ 1 KB.
- Pengunjung dengan **Do Not Track** atau **Global Privacy Control** aktif: hanya `page_view` agregat tanpa `source` rinci (opsi, bisa diaktifkan).

## 7. Agregasi dan retensi

- `refresh_daily_stats` (harian) mengisi `daily_stats`: per hari × tipe × sumber × media × kampanye × produk.
- Dashboard membaca `daily_stats`.
- `events` mentah disimpan **13 bulan**, lalu dihapus. `daily_stats` disimpan selamanya (tanpa data pribadi).

## 8. Metrik

### Dasbor admin (F2)
| Metrik | Definisi |
|---|---|
| Klik WhatsApp | Jumlah `wa_click` |
| Klik WA per kanal | Dikelompokkan per `source` dan `medium` |
| Sesi | Jumlah `session_hash` unik per hari |
| Tingkat klik WA | `wa_click` ÷ sesi |
| Produk diminati | Skor = `product_view` + 5 × `wa_click` per produk, 7 dan 30 hari |
| Kampanye | Klik per `utm_campaign` |
| Link kampanye | Klik per `short_code` |
| Modul marketing | Klik per hero, banner, highlight, tombol `/bio` |
| Pencarian tanpa hasil | Kata kunci yang sering dicari tapi kosong (bahan untuk menambah katalog) |

### Pesanan (F3)
| Metrik | Definisi |
|---|---|
| Pesanan per kanal | `orders.source` |
| Konversi | `order_submit` ÷ sesi |
| Nilai pesanan | Rata-rata `total_confirmed` (dari `orders`, bukan `events`) |
| Waktu konfirmasi | Rata-rata `submitted_at` → `confirmed_at` |
| Pesanan batal atau ditolak | Persentase |

### Kesehatan situs
| Metrik | Target | Sumber |
|---|---|---|
| LCP | < 2,0 dtk | Vercel Analytics |
| CLS | < 0,05 | Vercel Analytics |
| INP | < 200 ms | Vercel Analytics |
| Lighthouse mobile | ≥ 90 | CI |
| Error rate | < 0,5% permintaan | Sentry |

## 9. Privasi
- Tidak ada data pribadi di `events`. Ini dijaga oleh validasi skema dan uji.
- Tidak ada cookie pelacak. Penyimpanan lokal hanya untuk fungsi (Titipan, favorit, status highlight, sesi UTM).
- Kebijakan privasi menjelaskan apa yang dicatat. Lihat SECURITY.md bagian 9.
- Pixel iklan (F4) hanya aktif setelah persetujuan, dengan banner cookie yang jelas dan bisa ditolak.

## 10. Kriteria selesai
- Dashboard menampilkan klik WhatsApp per kanal dalam 1 hari setelah event terjadi.
- Tidak ada IP, nomor, atau nama di `events` (diuji otomatis).
- Pencatatan gagal tidak menimbulkan error terlihat bagi pembeli.
- Link bio dan Story memakai `/go/…` sehingga kanal terbaca walau referrer dihapus.
