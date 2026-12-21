# Pesanan, Pembayaran, dan Pemenuhan

> Status: **Draft v0.1**. Berlaku mulai **F3**. Di F1–F2 pesanan hanya berupa pesan WhatsApp (bagian 2).
> Dokumen terkait: [PRD](./PRD.md) bagian 5 · [DATA_MODEL](./DATA_MODEL.md) bagian 5.7 · [ADMIN](./ADMIN.md) bagian 10 · [SECURITY](./SECURITY.md)

## 1. Prinsip

1. **Pesanan dicatat sistem, dikonfirmasi manusia.** Harga dan stok barang outlet harus dicek admin di toko.
2. **Bayar setelah stok pasti.** Pembeli tidak diminta membayar sebelum admin mengonfirmasi.
3. **Pembayaran dikelola pemilik.** Tidak ada payment gateway. Sistem hanya menampilkan instruksi, menerima bukti, dan mencatat status.
4. **WhatsApp tetap jalur komunikasi.** Sistem melengkapi, tidak menggantikan.
5. **Pesanan tidak boleh hilang.** Tersimpan di database sebelum WhatsApp dibuka.
6. **Harga dihitung di server.** Klien tidak pernah dipercaya untuk harga.
7. **Setiap perubahan tercatat.** Riwayat status, barang, dan pembayaran tidak bisa diubah.

## 2. F1–F2: pesan lewat WhatsApp saja

Tanpa penyimpanan pesanan. Alur:
1. Pembeli mengisi Titipan (disimpan di `localStorage`).
2. Tap "Send to admin via WhatsApp".
3. `lib/whatsapp.ts` membentuk pesan dan membuka `https://wa.me/{nomor}?text={pesan}`.
4. Admin membalas di WhatsApp dan memproses di luar sistem.

Format pesan F1–F2:
```
Halo Jastip Premium, aku mau titip:
1. Adidas Campus 00s (Green) · size 40 · 1x · Rp610.000
2. Adidas Superstar Messi (Light Pink) · size 38 · 1x · Rp950.000
Estimasi total: Rp1.560.000
Tolong dicek stoknya ya.
```
Bila ada UTM, ditambah baris `Source: tiktok / bio`. Bila tautan terlalu panjang untuk WhatsApp (sekitar 2.000 karakter), pesan dipersingkat dan layar "WhatsApp tidak terbuka?" menyediakan tombol salin.

## 3. F3: pesanan tercatat

### 3.1 Membuat pesanan
Dari Titipan, pembeli mengisi:

| Bidang | Wajib | Catatan |
|---|---|---|
| Nama | ya | 2–60 karakter |
| Nomor WhatsApp | ya | Dinormalisasi ke format `62…`. Divalidasi |
| Pemenuhan | ya | Ambil langsung (default), Kurir, atau Instan |
| Alamat | hanya Kurir atau Instan | Nama penerima, alamat, kota, kode pos, catatan kurir |
| Catatan | tidak | Maks 300 karakter |
| Persetujuan privasi | ya | Kotak centang dengan tautan kebijakan. Versi disimpan |
| Notifikasi restock dan promo | tidak | Terpisah dari persetujuan di atas. Default tidak dicentang |

Langkah server (`createOrder`, server action):
1. **Pembatasan laju:** maks 5 pesanan per jam per hash IP, dan 3 per jam per nomor WhatsApp.
2. **Validasi Zod.** Maks 30 barang, jumlah per barang 1–10.
3. **Honeypot** dan pemeriksaan waktu isi (terlalu cepat dianggap bot) untuk spam.
4. **Hitung ulang harga** dari database (`estimateOrder` di `lib/orders/estimate.ts`), termasuk harga promo, promo fee, dan kode promo. Harga dari klien diabaikan.
5. **Upsert pelanggan** berdasarkan nomor WhatsApp.
6. **Buat** `orders`, `order_items` (snapshot), `order_events` dalam satu transaksi. Nomor `JP-YYMMDD-NNN`. `public_token` acak.
7. **Idempoten:** `idempotency_key` dibuat di klien per sesi Titipan. Kunci sama mengembalikan pesanan yang sama.
8. **Kembalikan** `{number, public_token, whatsapp_url}`.

Setelah itu klien:
- Mengosongkan Titipan.
- Menampilkan layar **"Pesanan terkirim"** dengan nomor order, tautan status, dan tombol "Buka WhatsApp".
- Membuka `whatsapp_url`. Bila gagal, layar yang sama menawarkan salin pesan. Pesanan sudah aman.

Pesan WhatsApp F3 menyertakan nomor order dan tautan status:
```
Halo Jastip Premium, aku mau titip (order JP-241220-003):
1. Adidas Campus 00s (Green) · size 40 · 1x · Rp610.000
2. ...
Estimasi total: Rp3.510.000
Pengambilan: Ambil langsung
Status: https://{domain}/pesanan/{token}
```

### 3.2 Halaman status pembeli (`/pesanan/[token]`)
Tanpa login. Dilindungi token acak 22 karakter. Menampilkan:
- Nomor order, tanggal, status (garis waktu), batch.
- Barang dan keadaan tiap barang (Menunggu cek, Ada, Harga berubah, Tidak tersedia).
- Total estimasi dan **total terkonfirmasi** (bila sudah).
- **Instruksi pembayaran** saat status `awaiting_payment` (rekening, QRIS, jumlah, batas waktu) dan formulir **unggah bukti bayar**.
- Riwayat singkat.
- Tombol "Tanya admin di WhatsApp" dengan nomor order terisi.
- Tombol "Batalkan pesanan" selama belum dibayar.

Halaman ini `noindex`, tanpa cache, dan tidak menampilkan alamat lengkap (hanya kota).

## 4. Status pesanan

| Status | Arti | Siapa yang mengubah |
|---|---|---|
| `submitted` | Pesanan masuk, menunggu admin | Sistem |
| `stock_checked` | Admin sudah mengecek semua barang, semua tersedia | Admin |
| `partially_confirmed` | Sebagian barang tersedia, sebagian tidak atau berubah harga | Admin |
| `awaiting_payment` | Pembeli menyetujui total terkonfirmasi, menunggu pembayaran | Admin |
| `paid` | Pembayaran terverifikasi lunas | Admin atau kasir |
| `purchased` | Barang sudah dibeli di JPO | Admin |
| `packed` | Barang dikemas | Admin |
| `ready` | Siap diambil atau dikirim | Admin |
| `delivered` | Sudah diserahkan atau tiba | Admin |
| `completed` | Selesai | Sistem (otomatis) atau admin |
| `cancelled` | Dibatalkan pembeli atau admin | Pembeli atau admin |
| `rejected` | Ditolak karena tidak ada satu pun barang tersedia | Admin |

```
submitted ──▶ stock_checked ────────────┐
    │  └────▶ partially_confirmed ──────┤
    │                                   ▼
    │                            awaiting_payment ──▶ paid ──▶ purchased ──▶ packed
    │                                   │                                       │
    ▼                                   ▼                                       ▼
 rejected / cancelled              cancelled                    ready ──▶ delivered ──▶ completed
```

### Transisi yang sah
| Dari | Ke |
|---|---|
| `submitted` | `stock_checked`, `partially_confirmed`, `rejected`, `cancelled` |
| `stock_checked` | `awaiting_payment`, `cancelled` |
| `partially_confirmed` | `awaiting_payment` (setelah pembeli setuju), `cancelled` |
| `awaiting_payment` | `paid`, `cancelled` |
| `paid` | `purchased`, `cancelled` (dengan refund atau kredit) |
| `purchased` | `packed`, `cancelled` (kasus khusus, owner) |
| `packed` | `ready` |
| `ready` | `delivered` |
| `delivered` | `completed` |

Trigger `orders_status_guard` menolak transisi lain. Setiap perubahan menulis `order_events`.

## 5. Konfirmasi stok dan harga

Admin membuka pesanan dan menandai **tiap barang**:

| Keadaan barang | Arti | Dampak |
|---|---|---|
| `confirmed` | Ada, harga sama | Dihitung dalam total |
| `price_changed` | Ada, harga berbeda | Admin mengisi `confirmed_unit_price`. Pembeli perlu setuju |
| `unavailable` | Tidak ada atau ukuran habis | Dikeluarkan dari total |
| `purchased` | Sudah dibeli di JPO | |
| `cancelled` | Dibatalkan | |

Aturan:
- `total_confirmed = Σ(confirmed_unit_price atau unit_price) × qty + fee − diskon` untuk barang `confirmed` dan `price_changed`.
- Bila ada `price_changed` atau `unavailable`, status menjadi `partially_confirmed`. Admin mengirim pesan WhatsApp templat "Konfirmasi stok" berisi rincian. Setelah pembeli setuju (balasan di WhatsApp), admin menekan "Pembeli setuju" dan status menjadi `awaiting_payment`.
- Bila semua barang tidak tersedia: `rejected`.
- Pembeli bisa melihat hasil konfirmasi di halaman status.
- **Tidak ada pengubahan harga diam-diam.** Setiap perubahan harga tercatat dan tampil ke pembeli.

## 6. Pembayaran (dikelola pemilik)

**Sistem tidak memproses uang.** Pembayaran terjadi di luar sistem (transfer bank atau QRIS). Sistem mencatat.

### 6.1 Instruksi
Saat `awaiting_payment`, halaman status dan pesan WhatsApp menampilkan:
- Jumlah yang harus dibayar (`total_confirmed` dikurangi pembayaran terverifikasi).
- Rekening (bank, nomor, nama pemilik) dan atau gambar QRIS dari `private.payment`.
- Batas waktu bayar (`payment_deadline`, default 24 jam).
- Catatan: "Sertakan nomor order {nomor} pada berita transfer jika bisa."

### 6.2 Bukti bayar
- Pembeli mengunggah foto atau tangkapan layar (jpeg/png/webp, maks 5 MB) lewat server ke bucket **privat** `payment-proofs`.
- Server memeriksa tipe sebenarnya, ukuran, dan membatasi laju. Satu pesanan maks 5 bukti.
- Pembeli juga boleh mengirim bukti lewat WhatsApp. Admin bisa mencatat pembayaran manual tanpa unggahan.

### 6.3 Pencatatan oleh admin
Di detail pesanan: **Catat pembayaran** (jumlah, metode, tanggal, catatan, lampirkan bukti).
- Status baris: `submitted` (dari unggahan pembeli), `verified`, `rejected`.
- Admin atau kasir memverifikasi dengan melihat bukti dan mencocokkan dengan mutasi rekening.
- `payment_state` pesanan dihitung otomatis: `unpaid`, `partial`, `paid`.
- Bila lunas, status pesanan menjadi `paid` (dengan konfirmasi admin).

### 6.4 Kasus
| Kasus | Penanganan |
|---|---|
| **DP dan pelunasan** | Beberapa baris `payment`. `partial` sampai jumlah verifikasi ≥ total |
| **Kelebihan bayar** | Selisih dicatat sebagai `credit` (kredit toko) atau `refund` |
| **Batas waktu lewat** | Job `expire_awaiting_payment` menandai pesanan dan memberi tahu admin. Admin memutuskan perpanjang atau batalkan. Tidak otomatis dibatalkan |
| **Pembatalan setelah bayar** | Catat `refund` (dikirim pemilik di luar sistem) atau `credit`. Status `cancelled` |
| **Barang tak tersedia setelah bayar** | Total dikoreksi, selisih jadi `refund` atau `credit` |
| **Bukti tidak sesuai** | Tolak dengan alasan. Pesan WhatsApp templat "Bukti bayar belum sesuai" |

### 6.5 Bukti pesanan
Halaman status dapat dicetak atau dibagikan sebagai ringkasan (nomor, barang, total, status bayar). Bukan faktur pajak. Tidak ada nomor rekening di bukti.

## 7. Pemenuhan

| Jenis | Detail |
|---|---|
| **Ambil langsung** (default) | Serah terima di area Alam Sutera. Admin menyepakati waktu dan titik lewat WhatsApp. Status `ready` memicu pesan "Siap diambil" |
| **Kurir** | Alamat diisi pembeli. Admin memesan kurir sendiri dan mengisi catatan resi. Ongkir disepakati di WhatsApp dan dicatat sebagai baris pembayaran atau catatan |
| **Instan** | Kurir instan (mis. Gojek, Grab) dipesan admin. Ongkir ditanggung pembeli, disepakati di WhatsApp |

Ongkir otomatis dan pelacakan resi ada di F4 (opsional). Sampai itu, pelacakan lewat catatan admin dan WhatsApp.

## 8. Batch dan pre-order

- Satu **batch** adalah satu putaran belanja ke JPO (`batches`). Admin membuat batch dengan waktu tutup.
- Pesanan yang masuk sebelum `closes_at` masuk batch terbuka. Sesudahnya masuk batch berikutnya, dengan pesan jelas di Titipan ("Batch ditutup. Pesananmu masuk giliran berikutnya, mulai {tanggal}").
- **Daftar belanja gabungan:** untuk satu batch, admin melihat semua barang yang harus dibeli, digabung per merek dan tenant, dengan jumlah dan ukuran. Dapat diekspor CSV atau dicetak.
- Hitung mundur batch tampil di announcement, banner, dan `/bio` (lihat MARKETING.md).
- Satu batch `open` pada satu waktu. Batch tertutup tidak menerima pesanan baru.

## 9. Kode promo dan promo fee

- **Promo fee** (mis. gratis fee di atas Rp1,5jt) dihitung otomatis di ringkasan Titipan dari promosi aktif. Final dikonfirmasi admin saat konfirmasi stok.
- **Kode promo** (F3): pembeli memasukkan kode di Titipan. Server memvalidasi (aktif, jadwal, batas pakai, syarat minimum, per pelanggan) dan menampilkan potongan. Pesan kesalahan jelas ("Kode sudah habis", "Belanja minimum Rp1.500.000").
- Promo yang berlaku disimpan di pesanan (`discount_total`, `promo_code_id`) dan tidak berubah walau promosi dihapus.

## 10. Notifikasi WhatsApp

Di F3 admin mengirim notifikasi dengan **satu ketukan**: tombol "Kirim pesan WhatsApp" di detail pesanan membuka `wa.me/{nomor pembeli}?text={templat terisi}`. Tiap pengiriman dicatat di `notification_log`.

Templat (diedit di Pengaturan, variabel dalam kurung kurawal):

| Kunci | Kapan | Isi contoh |
|---|---|---|
| `order_received` | Pesanan masuk | "Halo {nama}, pesananmu {nomor_order} sudah kami terima. Kami cek stoknya dulu ya. Status: {tautan_status}" |
| `stock_confirmed` | Semua tersedia | "Kabar baik, semua barang di {nomor_order} tersedia. Total {total}. Lanjut pembayaran?" |
| `partially_confirmed` | Ada yang berubah | "Ada perubahan di {nomor_order}: {rincian}. Total baru {total}. Setuju?" |
| `awaiting_payment` | Minta bayar | "Total {total}. Transfer ke {rekening} sebelum {batas_waktu}. Kirim bukti ya." |
| `payment_received` | Bayar terverifikasi | "Pembayaran {nomor_order} sudah kami terima. Terima kasih!" |
| `payment_rejected` | Bukti tak sesuai | "Bukti bayar {nomor_order} belum sesuai: {alasan}. Mohon kirim ulang." |
| `ready` | Siap | "Pesananmu {nomor_order} siap diambil. Kapan kamu bisa?" |
| `completed` | Selesai | "Terima kasih sudah titip di Jastip Premium!" |
| `cancelled` | Dibatalkan | "Pesanan {nomor_order} dibatalkan: {alasan}." |
| `payment_reminder` | Mendekati batas | "Pengingat: pesanan {nomor_order} menunggu pembayaran sampai {batas_waktu}." |

Notifikasi **otomatis** lewat WhatsApp Business API baru dipertimbangkan di F4 (opsional), bergantung pada volume.

## 11. Pembatalan

| Siapa | Kapan | Aturan |
|---|---|---|
| Pembeli | Selama `submitted` sampai `awaiting_payment` | Tombol di halaman status. Alasan opsional |
| Pembeli | Setelah dibayar | Lewat WhatsApp. Admin memutuskan dan mencatat refund atau kredit |
| Admin | Kapan saja sebelum `delivered` | Alasan wajib. Barang yang sudah dibeli di JPO ditangani manual (catatan) |
| Sistem | Tidak pernah membatalkan sendiri | Hanya menandai pesanan yang lewat batas bayar |

## 12. Privasi dan retensi

- Data pembeli: nama, nomor WhatsApp, alamat (hanya bila pengiriman). Tidak ada data lain.
- Persetujuan disimpan dengan versi kebijakan. Pemasaran terpisah dan default mati.
- Bukti bayar dihapus 12 bulan setelah pesanan selesai. Alamat dihapus 12 bulan setelah selesai.
- Pembeli bisa meminta data dihapus lewat WhatsApp. Admin menjalankan "Anonimkan pelanggan" (nama dan nomor diganti, riwayat angka dipertahankan).
- Log aplikasi tidak memuat nama atau nomor.
- Kebijakan privasi sebaiknya ditinjau ahli hukum sebelum F3 dirilis.

## 13. Keamanan pesanan

Ringkas (lengkap di SECURITY.md): harga dihitung ulang di server, pembatasan laju dan honeypot, token status acak, bukti bayar di bucket privat dengan URL bertanda tangan berumur pendek, validasi tipe file sebenarnya, transisi status dijaga trigger, semua perubahan tercatat.

## 14. Metrik

| Metrik | Arti |
|---|---|
| Waktu kirim → konfirmasi stok | Seberapa cepat admin merespons |
| Waktu konfirmasi → lunas | Hambatan pembayaran |
| Persentase pesanan ditolak atau dibatalkan | Kualitas katalog dan stok |
| Pertanyaan "status pesanan" di WhatsApp | Harus turun setelah F3 |
| Pesanan per kanal (IG, TikTok, bio) | Efektivitas marketing |

## 15. Kriteria selesai F3

- Pembeli bisa mengirim, melihat status, membatalkan, dan mengunggah bukti tanpa bertanya ke admin.
- Admin memproses pesanan dari inbox tanpa menyalin data dari chat.
- Tidak ada pesanan yang hilang walau WhatsApp gagal terbuka.
- Pengiriman ganda (tap dua kali) tidak membuat pesanan ganda.
- Semua transisi status tercatat dan transisi tidak sah ditolak.
- Uji e2e mencakup alur: kirim → konfirmasi → bayar → selesai, dan alur batal.
