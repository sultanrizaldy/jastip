# Model Data

> Status: **Draft v0.2** (menggantikan draf awal). Skema Postgres di Supabase untuk seluruh fase.
> Dokumen terkait: [PRD](./PRD.md) · [ARCHITECTURE](./ARCHITECTURE.md) · [ADMIN](./ADMIN.md) · [ORDERS](./ORDERS.md) · [MARKETING](./MARKETING.md) · [SECURITY](./SECURITY.md) · [MIGRATION](./MIGRATION.md)

Aturan proyek: setiap tabel baru wajib punya **RLS** dan **migrasi** di `supabase/migrations`, dan dokumen ini diperbarui di PR yang sama. Tabel dibuat **pada fasenya**, bukan sekaligus. Kolom "Fase" di bawah menunjukkan kapan migrasinya dibuat.

---

## 1. Konvensi

| Hal | Aturan |
|---|---|
| Primary key | `id uuid primary key default gen_random_uuid()`. Kecuali dicatat lain |
| Waktu | `timestamptz`, disimpan UTC. Tampilan WIB (Asia/Jakarta) di aplikasi |
| Uang | **integer rupiah**, tanpa desimal. Nama kolom berakhiran harga, fee, total. Format hanya lewat `lib/format.ts` |
| Persen | `smallint` 0–100 |
| Teks | `text` dengan `check (char_length(...) <= N)` untuk kolom yang tampil di UI |
| Slug | huruf kecil, angka, tanda hubung. Unik. Dibuat dari merek + nama |
| Audit | `created_at`, `updated_at` (trigger `set_updated_at`), dan `updated_by uuid` pada tabel yang diedit admin |
| Konkurensi | Pengeditan memakai penguncian optimis: server action menerima `updated_at` yang dilihat admin dan menolak bila berbeda (pesan "Sudah diubah orang lain", pilihan muat ulang atau timpa) |
| Penghapusan | Produk tidak dihapus: status `archived`. Tabel pesanan tidak pernah dihapus. Tabel konten marketing boleh dihapus |
| Enum | Postgres enum untuk nilai yang stabil, `text` + `check` untuk nilai yang sering bertambah |
| Nama | snake_case, tabel jamak, kunci asing `<tabel_tunggal>_id` |
| Foto | Menyimpan path Storage, bukan URL. URL dibentuk di `lib/images.ts` |

## 2. Gambaran relasi

```mermaid
erDiagram
  brands ||--o{ products : has
  categories ||--o{ products : has
  products ||--o{ product_variants : has
  products ||--o{ product_images : has
  products }o--o{ tags : tagged
  products }o--o{ collections : in
  batches ||--o{ orders : groups
  customers ||--o{ orders : places
  orders ||--|{ order_items : contains
  orders ||--o{ order_events : logs
  orders ||--o{ payments : receives
  products ||--o{ order_items : snapshot_of
  promotions ||--o{ promo_codes : issues
  promo_codes ||--o{ orders : applied_to
  admins ||--o{ audit_log : acts
  utm_links ||--o{ events : tracked_by
```

## 3. Ringkasan tabel per fase

| Fase | Tabel |
|---|---|
| **F1** | `admins`, `brands`, `categories`, `tags`, `products`, `product_tags`, `product_variants`, `product_images`, `slug_redirects`, `settings`, `import_runs`, `admin_saved_views` |
| **F2** | `collections`, `collection_products`, `batches`, `announcements`, `hero_slides`, `promo_banners`, `highlights`, `bio_links`, `utm_links`, `promotions`, `faqs`, `static_pages`, `events`, `daily_stats` |
| **F3** | `customers`, `orders`, `order_items`, `order_events`, `payments`, `promo_codes`, `restock_requests`, `notification_log`, `audit_log` |
| **F4** | `customer_accounts`, `reviews`, `shipments`, `admin_invites` |
| **F5** | `vendors` (multi-penjual), `loyalty_ledger`, `broadcasts` |

> `audit_log` baru dibuat di F3 sesuai PRD, tetapi fungsi trigger audit sebaiknya disiapkan sejak F1 supaya tabel penting sudah tercatat. Lihat bagian 8.

---

## 4. Enum

```sql
create type admin_role      as enum ('owner', 'editor', 'cashier');
create type product_status  as enum ('draft', 'available', 'sold_out', 'hidden', 'archived');
create type stock_state     as enum ('in_stock', 'limited', 'out');
create type tag_kind        as enum ('badge', 'style', 'campaign');
create type collection_kind as enum ('manual', 'smart');
create type batch_status    as enum ('upcoming', 'open', 'closed', 'completed');
create type promo_kind      as enum ('fee_waiver', 'fee_percent_off', 'price_percent_off', 'price_amount_off');
create type promo_scope     as enum ('all', 'brand', 'category', 'collection', 'product');
create type order_status    as enum ('submitted', 'stock_checked', 'partially_confirmed', 'awaiting_payment',
                                     'paid', 'purchased', 'packed', 'ready', 'delivered', 'completed',
                                     'cancelled', 'rejected');
create type payment_state   as enum ('unpaid', 'partial', 'paid', 'refunded', 'credit');
create type fulfillment     as enum ('pickup', 'courier', 'instant');
create type item_state      as enum ('pending', 'confirmed', 'price_changed', 'unavailable', 'purchased', 'cancelled');
create type payment_kind    as enum ('payment', 'refund', 'credit');
create type payment_method  as enum ('bank_transfer', 'qris', 'cash', 'other');
create type verify_state    as enum ('submitted', 'verified', 'rejected');
create type event_type      as enum ('page_view', 'product_view', 'wa_click', 'order_submit', 'share', 'bio_click',
                                     'search', 'banner_click', 'follow_click');
```

---

## 5. Tabel

### 5.1 Pengguna dan peran

#### `admins` (F1)
| Kolom | Tipe | Catatan |
|---|---|---|
| `user_id` | uuid pk | fk `auth.users(id)` on delete cascade |
| `display_name` | text | |
| `role` | admin_role | default `editor`. Satu `owner` minimal |
| `is_active` | bool | default true. Nonaktif berarti tidak bisa masuk |
| `invited_by` | uuid? | fk `admins.user_id` |
| `created_at`, `updated_at` | timestamptz | |

Fungsi bantu (dipakai policy RLS):
```sql
create function is_admin() returns bool language sql stable security definer as $$
  select exists (select 1 from admins where user_id = auth.uid() and is_active);
$$;
create function admin_role_is(variadic roles admin_role[]) returns bool language sql stable security definer as $$
  select exists (select 1 from admins where user_id = auth.uid() and is_active and role = any(roles));
$$;
```

### 5.2 Katalog (F1)

#### `brands`
`name` (unik), `slug` (unik), `logo_path?`, `tenant_note?` (lokasi tenant di JPO), `is_featured bool`, `sort_order int`, `description?`, `seo_title?`, `seo_description?`.

#### `categories`
`name`, `slug` (unik), `parent_id?` (fk `categories`, untuk subkategori), `sort_order`, `cover_path?`, `description?`. Awal: Sneakers, Slippers, Bags, Baju, Dompet.

#### `tags`
`name`, `slug` (unik), `kind tag_kind`. Contoh `badge`: New, Restock, Pre-order, Last call. `style`: Chunky, Retro. `campaign`: Mega Sale Des.

#### `products`
| Kolom | Tipe | Catatan |
|---|---|---|
| `slug` | text unik | dari merek + nama + warna |
| `legacy_id` | text? unik | ID lama dari Sheet (mis. `L353`), untuk pemetaan impor |
| `brand_id` | fk | not null |
| `category_id` | fk | not null |
| `name` | text | max 120 |
| `color` | text? | "Green", "Black, Beige". Di sheet lama ini kolom `variant` |
| `description` | text? | max 2000 |
| `store_price` | int | harga label di toko. check ≥ 0 |
| `store_sale_price` | int? | harga setelah diskon toko. check ≤ `store_price` |
| `fee` | int | fee jastip, default 0 |
| `selling_price` | int | harga akhir ke pembeli. Disimpan, bukan dihitung ulang |
| `ecommerce_price` | int? | harga pembanding di e-commerce. Opsional |
| `ecommerce_url` | text? | sumber pembanding |
| `ecommerce_checked_at` | timestamptz? | kapan terakhir dicek |
| `promo_price` | int? | harga promo (L1). check < `selling_price` |
| `promo_starts_at`, `promo_ends_at` | timestamptz? | promo aktif bila sekarang di antara keduanya |
| `status` | product_status | default `draft` |
| `published_at` | timestamptz? | tampil publik bila status `available` dan `published_at <= now()`. Juga dasar badge "New" |
| `badges` | text[] | badge manual, nilai dari daftar tetap |
| `is_featured` | bool | tampil di rak unggulan |
| `sort_weight` | int | default 0, untuk urutan manual |
| `source_url` | text? | link produk di toko. **Hanya admin** |
| `admin_note` | text? | catatan internal. **Hanya admin** |
| `save_pct` | smallint | **generated**: `round((1 - selling_price::numeric / ecommerce_price) * 100)` bila `ecommerce_price > 0` dan lebih besar dari `selling_price`, selain itu null |
| `discount_pct` | smallint | **generated**: persen diskon toko dari `store_price` ke `store_sale_price` |
| `search` | tsvector | dari nama, merek, kategori, warna, dan tag (config `simple`). **Dipelihara trigger**, bukan kolom generated, karena memakai tabel lain. Disegarkan saat produk, tag produk, nama merek, kategori, atau tag berubah |
| `created_by`, `updated_by` | uuid | |

Aturan bisnis yang ditegakkan database (constraint atau trigger):
- `selling_price >= 0`. Bila `store_sale_price` ada: `store_sale_price <= store_price`.
- `promo_price` hanya boleh diisi bersama `promo_starts_at` dan `promo_ends_at`, dan `promo_ends_at > promo_starts_at`.
- Produk berstatus `available` wajib punya minimal satu foto (trigger saat ubah status).
- Slug unik dan tidak berubah otomatis setelah terbit (agar URL tetap).

Saran `selling_price` di form: `coalesce(store_sale_price, store_price) + fee`. Admin boleh menimpa.

**Indeks**
```
(status, published_at desc)
(brand_id, status)
(category_id, status)
(is_featured) where is_featured
(save_pct desc nulls last) where status = 'available'
gin (search)
gin (name gin_trgm_ops)
unique (slug), unique (legacy_id)
```

#### `product_variants` (ukuran)
| Kolom | Tipe | Catatan |
|---|---|---|
| `product_id` | fk | on delete cascade |
| `size_label` | text | "40", "M", "One size". Unik per produk |
| `state` | stock_state | default `in_stock` |
| `stock` | int? | opsional. Diisi mulai F3 bila stok angka dipakai |
| `sort_order` | int | |

Produk tanpa varian berarti ukuran tidak ditentukan (pembeli menulis catatan). Produk tidak otomatis `sold_out` saat semua varian `out`: trigger menyarankan, admin yang memutuskan.

#### `product_images`
| Kolom | Tipe | Catatan |
|---|---|---|
| `product_id` | fk | on delete cascade |
| `storage_path` | text | bucket `product-images` |
| `width`, `height` | int | |
| `blur_data_url` | text | placeholder buram, ≤ 1 KB |
| `alt` | text? | bila kosong dibentuk dari merek + nama + warna |
| `sort_order` | int | urutan 0 adalah cover |
| `ring_x`, `ring_y`, `ring_w`, `ring_h` | smallint? | penanda ring (per mil, 0–1000 dari lebar atau tinggi foto). **Semua terisi atau semua kosong** (check) |
| `hand_note` | text? | catatan tulisan tangan di atas foto, max 40 |

#### `product_tags`
`product_id`, `tag_id`. Primary key gabungan.

#### `slug_redirects`
`old_slug` (pk), `product_id`, `created_at`. Diisi trigger saat `products.slug` berubah setelah terbit. Dipakai untuk redirect 301 (lihat SEO.md).

### 5.3 Pengaturan dan impor (F1)

#### `settings`
Pasangan kunci dan nilai untuk konfigurasi yang diedit admin. `key text pk`, `value jsonb`, `updated_by`, `updated_at`. Akses baca publik hanya untuk kunci berawalan `public.`.

| Kunci | Isi | Publik |
|---|---|---|
| `public.store` | `{name, address, maps_url, hours}` | ya |
| `public.whatsapp` | `{number, channel_url, greeting}` | ya |
| `public.social` | `{instagram, tiktok}` | ya |
| `public.trust_points` | array `{title, subtitle}` | ya |
| `public.bio` | `{tagline, show_countdown, batch_id}` | ya |
| `public.seo` | `{title_template, default_description, og_default_path}` | ya |
| `public.cart` | `{fee_note, estimate_disclaimer}` | ya |
| `private.payment` | `{accounts: [{bank, number, holder}], qris_path, deadline_hours}` | tidak (F3, ditampilkan lewat server pada pesanan) |
| `private.templates` | `{order_received, stock_confirmed, awaiting_payment, paid, ready, completed, cancelled}` | tidak |
| `private.shipping` | `{pickup_note, courier_options[]}` | tidak |

#### `import_runs`
`id`, `source` (`google_sheet`, `csv`), `started_at`, `finished_at`, `created_by`, `stats jsonb` (total, dibuat, diperbarui, dilewati, foto gagal), `report jsonb` (baris gagal dan alasannya), `dry_run bool`.

### 5.4 Koleksi dan batch (F2)

#### `collections`
`slug` (unik), `title`, `subtitle?`, `kind collection_kind`, `rule jsonb?` (untuk `smart`: `{brand_ids, category_ids, tag_ids, price_max, min_save_pct, only_new_days}`), `cover_path?`, `starts_at?`, `ends_at?`, `is_active`, `sort_order`, `seo_title?`, `seo_description?`.
#### `collection_products`
`collection_id`, `product_id`, `sort_order`. Dipakai untuk koleksi `manual`.

#### `batches`
Satu kunjungan atau putaran belanja ke JPO.
`name` ("Batch 21 Des"), `opens_at`, `closes_at`, `visit_date?`, `status batch_status`, `note?`. Dipakai untuk countdown (F2) dan mengelompokkan pesanan (F3). Hanya satu batch berstatus `open` pada satu waktu (unique partial index).

### 5.5 Marketing (F2)

> Catatan implementasi (migrasi 0101–0105): `bg` memakai enum `marketing_bg` (`blush`, `lav`, `butter`, `ink`, `rasp`). Tujuan tautan (`*_href`) divalidasi di basis data: hanya `/…` atau `https://…`. `utm_links` hanya bisa dibaca admin; rute `/go/{kode}` memakai service role. `events` hanya ditulis lewat server (service role); admin `owner` dan `editor` membaca. `batches` yang berstatus `open` atau `closed` boleh dibaca publik untuk hitung mundur.

Semua tabel marketing punya: `is_active bool`, `starts_at?`, `ends_at?`, `sort_order int`, `created_by`, `updated_by`. Modul tampil bila `is_active` dan sekarang berada di antara `starts_at` dan `ends_at`. Isi lengkap dan aturan tampil ada di [MARKETING.md](./MARKETING.md).

#### `announcements`
`style` (`ink`, `rasp`, `butter`, `blush`), `text` (max 90), `link_label?`, `link_href?`, `countdown_to?` atau `batch_id?`, `dismissible bool`, `placement` (`site`, `bio`).

#### `hero_slides`
`template` (`collage`, `spotlight`, `text`), `eyebrow?`, `headline`, `accent_word?` (kata yang dimiringkan), `body?`, `cta_label?`, `cta_href?`, `tab_label` (mis. "Sale"), `bg` (`blush`, `lav`, `butter`, `ink`), `product_id?` (untuk `spotlight`), `images jsonb` (maks 3: `{path, rotate, ring?: {x,y,w,h}}`), `hand_note?`, `sticker_text?`, `sticker_big?`.

#### `promo_banners`
`kind` (`countdown`, `free_fee`, `channel`, `custom`), `title`, `accent_word?`, `body?`, `cta_label?`, `cta_href?`, `bg`, `image_path?`, `batch_id?`, `slot int` (urutan di beranda).

#### `highlights`
Lingkaran gaya story. `label` (max 14), `image_path`, `href`, `badge_text?`, `version int` (naikkan untuk menandai "belum dilihat" lagi).

#### `bio_links`
Tombol di halaman `/bio`. `title`, `subtitle?`, `image_path?`, `icon?` (`whatsapp`, `instagram`, `tiktok`), `href`, `style` (`blush`, `rasp`, `ink`, `white`).

#### `utm_links`
`name`, `short_code` (unik, untuk `/go/{kode}`), `destination_path`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_content?`, `created_by`.

#### `promotions`
Aturan promosi untuk harga dan fee (L1–L3).
| Kolom | Tipe | Catatan |
|---|---|---|
| `name` | text | |
| `kind` | promo_kind | `fee_waiver`, `fee_percent_off`, `price_percent_off`, `price_amount_off` |
| `value` | int | persen atau rupiah, sesuai kind |
| `min_subtotal` | int? | syarat belanja minimum (mis. 1.500.000) |
| `scope` | promo_scope | |
| `scope_ids` | uuid[] | id merek, kategori, koleksi, atau produk sesuai `scope` |
| `priority` | int | angka kecil menang |
| `stackable` | bool | default false |
| `show_banner` | bool | tampilkan di ringkasan Titipan dan banner |
| `starts_at`, `ends_at`, `is_active` | | |

#### `admin_saved_views`
Tampilan filter tersimpan per admin di daftar produk dan pesanan. `user_id`, `scope` (`products`, `orders`), `name`, `filters jsonb`, `sort_order`. Hanya pemiliknya yang bisa membaca dan menulis.

#### `faqs`
`question`, `answer` (markdown ringan), `group` (`order`, `payment`, `shipping`, `general`), `sort_order`, `is_active`.

#### `static_pages`
`slug` (unik), `title`, `body_md`, `is_published`, `seo_title?`, `seo_description?`. Awal: `how-it-works`, `about`, `size-guide` (F3), `privacy` (F3), `terms`.

### 5.6 Pelacakan (F2)

#### `events`
Hanya data agregat dan anonim. **Tanpa IP, tanpa nomor, tanpa cookie pelacak.**
| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | bigint identity | |
| `occurred_at` | timestamptz | default now() |
| `type` | event_type | |
| `product_id` | uuid? | |
| `session_hash` | text | hash harian dari (IP + user agent + garam harian). Tidak bisa dibalik, berubah tiap hari |
| `source`, `medium`, `campaign`, `content` | text? | dari UTM |
| `path` | text | tanpa query yang berisi data pribadi |
| `referrer_host` | text? | hanya host |
| `device` | text | `mobile`, `desktop`, `tablet` |
| `meta` | jsonb | mis. `{share_target: "ig_story"}` |

Indeks: `(occurred_at desc)`, `(type, occurred_at)`, `(product_id, occurred_at)`. Retensi 13 bulan (job terjadwal). Jika volume besar, partisi bulanan.

#### `daily_stats`
Agregat harian: `day`, `type`, `source`, `medium`, `campaign`, `product_id?`, `count`, `unique_sessions`. Diisi job harian dari `events`. Dashboard membaca tabel ini, bukan `events` mentah.

### 5.7 Pesanan (F3)

Alur dan aturan lengkap ada di [ORDERS.md](./ORDERS.md).

#### `customers`
| Kolom | Tipe | Catatan |
|---|---|---|
| `name` | text | |
| `whatsapp` | text unik | format E.164 tanpa plus, mis. `6285121804117` |
| `note` | text? | catatan admin |
| `consent_at` | timestamptz | waktu persetujuan kebijakan privasi |
| `consent_version` | text | versi kebijakan yang disetujui |
| `marketing_opt_in` | bool | default false. Hanya true bila pembeli memilih |
| `orders_count`, `total_confirmed` | int | diperbarui trigger |
| `first_order_at`, `last_order_at` | timestamptz? | |

#### `orders`
| Kolom | Tipe | Catatan |
|---|---|---|
| `number` | text unik | `JP-YYMMDD-NNN`, urut per hari |
| `public_token` | text unik | 22 karakter acak. Dipakai di tautan status pembeli. Tidak bisa ditebak |
| `customer_id` | fk | |
| `batch_id` | fk? | |
| `status` | order_status | default `submitted` |
| `payment_state` | payment_state | default `unpaid`. Dihitung dari `payments` |
| `fulfillment` | fulfillment | default `pickup` |
| `address` | jsonb? | hanya bila `courier` atau `instant` |
| `buyer_note` | text? | |
| `admin_note` | text? | internal |
| `subtotal_estimated` | int | jumlah estimasi saat dikirim |
| `fee_total` | int | |
| `discount_total` | int | |
| `total_confirmed` | int? | diisi setelah konfirmasi |
| `promo_code_id` | fk? | |
| `source`, `medium`, `campaign` | text? | UTM saat pesanan dibuat |
| `idempotency_key` | text unik | mencegah pesanan ganda saat tap dua kali |
| `whatsapp_opened_at` | timestamptz? | kapan pembeli membuka WhatsApp |
| `submitted_at`, `confirmed_at`, `paid_at`, `completed_at`, `cancelled_at` | timestamptz? | |
| `cancel_reason` | text? | |
| `payment_deadline` | timestamptz? | batas bayar setelah stok dikonfirmasi |

Indeks: `(status, submitted_at desc)`, `(customer_id)`, `(batch_id, status)`, `(payment_state)`.

#### `order_items`
Menyimpan **salinan (snapshot)** data produk saat dipesan, supaya riwayat tetap benar walau produk berubah.
`order_id`, `product_id?` (set null bila produk dihapus), `brand_name`, `product_name`, `color?`, `size_label?`, `image_path?`, `qty` (≥ 1), `unit_price`, `unit_fee`, `ecommerce_price?`, `state item_state`, `confirmed_unit_price?`, `admin_note?`.

#### `order_events`
Riwayat setiap perubahan. `order_id`, `kind` (`status`, `item`, `payment`, `note`, `message`), `from_status?`, `to_status?`, `actor_type` (`admin`, `buyer`, `system`), `actor_id?`, `note?`, `meta jsonb`, `created_at`. Hanya `INSERT`, tidak pernah diubah.

#### `payments`
Pembayaran dikelola pemilik. Sistem hanya mencatat.
`order_id`, `kind payment_kind`, `method payment_method`, `amount` (> 0), `state verify_state` (default `submitted`), `proof_path?` (bucket privat), `paid_at?`, `verified_by?`, `verified_at?`, `note?`.
`orders.payment_state` dihitung: `unpaid` bila tidak ada pembayaran terverifikasi, `partial` bila jumlah verifikasi < `total_confirmed`, `paid` bila ≥, `refunded` atau `credit` dari baris berjenis `refund` atau `credit`.

#### `promo_codes`
`code` (unik, huruf besar), `promotion_id`, `max_uses?`, `used_count`, `per_customer_limit?`, `starts_at?`, `ends_at?`, `is_active`.

#### `restock_requests`
`product_id`, `variant_id?`, `whatsapp`, `created_at`, `notified_at?`. Unik `(product_id, variant_id, whatsapp)`. Hanya data yang dibutuhkan untuk memberi tahu.

#### `notification_log`
`order_id?`, `to_whatsapp`, `template_key`, `body`, `channel` (`wa_link`, `api`), `sent_by?`, `sent_at`. Mencatat pesan yang dikirim admin dari sistem.

#### `audit_log`
`id` bigint identity, `at`, `actor_id?`, `action` (`insert`, `update`, `delete`), `table_name`, `row_id`, `before jsonb?`, `after jsonb?`. Hanya `INSERT`. Tidak mencatat kolom sensitif (bukti bayar, nomor rekening).

### 5.8 Lanjutan (F4–F5)

| Tabel | Isi |
|---|---|
| `customer_accounts` | `user_id` (auth) ↔ `customer_id`. Login lewat OTP WhatsApp atau Google |
| `reviews` | `order_item_id` (unik), `rating 1–5`, `body`, `photo_paths[]`, `state` (`pending`, `published`, `hidden`). Hanya dari pembeli terverifikasi |
| `shipments` | `order_id`, `courier`, `tracking_no`, `status`, `shipped_at`, `delivered_at` |
| `admin_invites` | `email`, `role`, `token_hash`, `expires_at`, `accepted_at` |
| `vendors` (F5) | penjual lain. Menambah `vendor_id` ke produk, pesanan, dan admin |
| `loyalty_ledger` (F5) | poin per pelanggan |
| `broadcasts` (F5) | riwayat siaran ke pelanggan yang setuju |

---

## 6. View dan fungsi

### `v_products_public` (F1)
View `security_invoker` yang **menyembunyikan** `source_url`, `admin_note`, `created_by`, `updated_by`. Menghitung:
- `is_visible`: `status in ('available','sold_out')` dan `published_at <= now()`.
- `effective_price`: `promo_price` bila promo aktif, selain itu `selling_price`.
- `is_new`: `published_at > now() - interval '14 days'`.
- `badges_effective`: gabungan `badges` manual dan badge otomatis (`new`, `last_call` bila batch ditutup < 24 jam, `restock`, `under_1_5jt`).
- `cover_path`, `cover_blur`, `image_count`.

Aplikasi publik **hanya** membaca view ini, tidak langsung dari `products`.

### Fungsi
| Fungsi | Tugas |
|---|---|
| `active_promotions(at timestamptz)` | Daftar promosi aktif pada waktu tertentu |
| ~~`estimate_cart(items jsonb, code text)`~~ | **Diganti** oleh `estimateOrder` di `src/lib/orders/estimate.ts` (TypeScript, dipakai server). Satu sumber kebenaran dengan `lib/pricing.ts` dan tanpa menduplikasi aturan harga di SQL |
| `anonymize_customer(uuid)` | Mengganti nama, nomor, catatan, dan alamat pelanggan dengan penanda, mengosongkan catatan pesanan dan log pesan. Pesanan dan angka tetap. Hanya `service_role`; action menghapus bukti bayar dari storage lebih dulu (migrasi 0206) |
| `admin_module_clicks(p_days int default 30)` | Klik `banner_click` dan `bio_click` per modul dan id selama `p_days` hari (1 sampai 366), 12 teratas. `security invoker`: RLS `events` tetap menentukan siapa yang melihat data. Hanya `authenticated` (migrasi 0207) |
| `admin_catalog_health()` | Jumlah produk tayang, draf, habis, dan **produk** tanpa foto, dalam satu panggilan. `security invoker`, hanya `authenticated` (migrasi 0207) |
| `claim_promo_code(uuid)` / `release_promo_code(uuid)` | Menambah atau mengembalikan satu pemakaian kode promo secara atomik. Hanya `service_role`. Mengembalikan false bila kode habis, nonaktif, atau di luar jadwal (migrasi 0205) |
| `next_order_number()` | Nomor `JP-YYMMDD-NNN`, urut per hari, aman dari balapan (advisory lock) |
| `refresh_daily_stats(day date)` | Mengisi `daily_stats` dari `events` |
| `search_products(q text, ...)` | Pencarian: FTS lebih dulu, lalu fallback trigram bila hasil sedikit |

## 7. Pencarian

- Konfigurasi FTS `simple` (nama merek dan produk tidak perlu stemming bahasa).
- `search` berisi nama, merek, kategori, warna, dan tag. Bobot: nama (A), merek (A), kategori dan warna (B), tag (C).
- Fallback `pg_trgm` untuk salah ketik ("campos" → "campus"), ambang kemiripan 0,3.
- Hasil diurutkan: relevansi, lalu `save_pct`, lalu `published_at`.

## 8. Trigger

| Trigger | Tabel | Tugas |
|---|---|---|
| `set_updated_at` | semua yang punya `updated_at` | Mengisi `updated_at` |
| `products_guard` | `products` | Menegakkan aturan bisnis (bagian 5.2), minimal satu foto sebelum `available` |
| `product_images_ring_check` | `product_images` | Ring semua terisi atau semua kosong |
| `audit_row` | `products`, `product_variants`, `brands`, `categories`, `settings`, `promotions`, `orders`, `payments`, `admins` | Menulis `audit_log` (sebelum dan sesudah) |
| `orders_status_guard` | `orders` | Hanya transisi status yang sah (lihat ORDERS.md) |
| `orders_log_status` | `orders` | Menulis `order_events` saat status berubah |
| `payments_recalc` | `payments` | Menghitung ulang `orders.payment_state` |
| `customers_counters` | `orders` | Memperbarui `orders_count`, `total_confirmed` |
| `batches_single_open` | `batches` | Hanya satu batch `open` |

## 9. RLS

RLS **aktif di semua tabel**. Tidak ada tabel tanpa policy.

| Tabel atau objek | anon (publik) | admin `editor` | admin `cashier` | admin `owner` |
|---|---|---|---|---|
| `v_products_public`, `brands`, `categories`, `tags` | baca | tulis | baca | tulis |
| `products` (tabel langsung) | hanya kolom publik pada baris yang terlihat (`source_url`, `admin_note`, `legacy_id`, `created_by`, `updated_by` tidak diberikan). Aplikasi tetap membaca lewat `v_products_public` | tulis | baca | tulis |
| `product_variants`, `product_images`, `product_tags` | baca bila produk terlihat | tulis | baca | tulis |
| `collections`, `highlights`, `hero_slides`, `promo_banners`, `announcements`, `bio_links`, `faqs`, `static_pages` | baca yang aktif dan dalam jadwal | tulis | baca | tulis |
| `settings` | baca kunci `public.*` | tulis `public.*` | baca | tulis semua |
| `slug_redirects` | baca (server) | tulis lewat trigger | baca | tulis |
| `admin_saved_views` | tidak | milik sendiri | milik sendiri | milik sendiri |
| `promotions`, `utm_links`, `batches` | baca yang aktif (promotions, batches) | tulis | baca | tulis |
| `events` | **hanya insert** lewat server | baca | tidak | baca |
| `customers`, `orders`, `order_items`, `order_events` | **tidak ada akses** | baca | baca dan ubah status pesanan | baca dan tulis |
| `payments` | **tidak ada akses** | baca | tulis | tulis |
| `restock_requests` | **hanya insert** lewat server | baca | baca | baca |
| `audit_log` | tidak | tidak | tidak | baca |
| `admins` | tidak | baca diri sendiri | baca diri sendiri | tulis |

Catatan penting:
- **Pesanan dibuat dan dibaca lewat server** (server action dengan service role, divalidasi Zod, dibatasi laju). Anon tidak pernah menyentuh tabel pesanan. Pembeli melihat statusnya lewat `public_token` yang diverifikasi di server.
- `anon` hanya mendapat kolom publik dari `products` (grant per kolom + policy baris terlihat), jadi `select *` oleh anon sengaja gagal. Aplikasi membaca lewat `v_products_public` (`security_invoker`), bukan langsung dari tabel.
- Kunci service role hanya di server dan script. Tidak pernah di kode klien atau variabel `NEXT_PUBLIC_*`.
- Setiap policy diuji di `supabase/tests` (pgTAP atau skrip SQL) sebelum migrasi digabung.

## 10. Storage

| Bucket | Akses baca | Tulis | Isi |
|---|---|---|---|
| `product-images` | publik | admin | Foto produk. Path: `{product_id}/{uuid}.webp`. Maks 8 MB, jpeg/png/webp. Dikompres di klien |
| `marketing-assets` | publik | admin | Foto hero, banner, highlight, `/bio`, kartu share dasar |
| `payment-proofs` | **privat** (URL bertanda tangan, kedaluwarsa 5 menit) | pembeli lewat server, admin baca | Bukti bayar. Dihapus otomatis 12 bulan setelah pesanan selesai |
| `exports` | **privat** | server | Ekspor CSV sementara. Dihapus 24 jam |

## 11. Migrasi

Satu berkas SQL per perubahan, bernomor, di `supabase/migrations`:

```
0001_extensions_and_helpers.sql      pgcrypto, pg_trgm, unaccent, set_updated_at, is_admin
0002_admins.sql
0003_catalog.sql                     brands, categories, tags, products, variants, images, product_tags
0004_catalog_rls.sql
0005_settings_import.sql
0006_views_search.sql                v_products_public, search_products
0007_storage.sql
        ── rilis F1 ──
0101_collections_batches.sql
0102_marketing.sql
0103_promotions.sql
0104_content.sql                     faqs, static_pages
0105_events.sql
        ── rilis F2 ──
0201_customers_orders.sql
0202_payments.sql
0203_promo_codes_restock.sql
0204_audit.sql
0205_orders_rls_triggers.sql
        ── rilis F3 ──
```

Aturan: migrasi yang sudah digabung tidak diedit. Perubahan baru berarti berkas baru. Tipe TypeScript dibuat ulang dengan `pnpm db:types` setiap kali migrasi berubah.

## 12. Data awal (`seed.sql`)

- Kategori: Sneakers, Slippers, Bags, Baju, Dompet (sesuai kategori di Sheet lama: Shoes, Slipper, Bag, Shirt, Wallet).
- Tag badge: New, Restock, Pre-order, Last call.
- `settings` dengan nilai awal: nomor WhatsApp dari `NEXT_PUBLIC_WA_NUMBER`, handle sosial `@handle.kamu` (placeholder), tiga poin kepercayaan.
- FAQ awal dari situs lama.
- Admin pertama: dibuat manual lewat Supabase (role `owner`), bukan dari seed.
- Data contoh produk hanya untuk lingkungan lokal dan preview, tidak pernah di produksi.

## 13. Skala dan kinerja

| Aspek | Target |
|---|---|
| Produk | ≥ 5.000 tanpa mengubah skema |
| Pesanan | ratusan per bulan. Tanpa partisi |
| `events` | puluhan ribu per hari. Partisi bulanan bila melebihi sekitar 10 juta baris |
| Katalog | Query terindeks, tanpa `select *`, paginasi berbasis kursor (`published_at`, `id`) |
| Foto | Maks 8 foto per produk. Ukuran dilayani lewat `next/image` |
| Cadangan | Backup harian Supabase. Pemulihan titik waktu (PITR) saat F3 mulai menyimpan pesanan |

## 14. Pemetaan dari Google Sheet lama

Lihat [MIGRATION.md](./MIGRATION.md) untuk pemetaan kolom, aturan pembersihan, dan laporan impor.

## 15. Keputusan terbuka yang mempengaruhi skema

| Pertanyaan | Dampak | Usulan |
|---|---|---|
| Stok angka atau tersedia/habis? | `product_variants.stock` dipakai atau tidak | `state` di F1, `stock` mulai F3 |
| Pembeli mengisi alamat? | Kolom `orders.address` dan validasi | Hanya bila pengiriman |
| Promo fee otomatis di Titipan? | `estimate_cart` | Otomatis, final dikonfirmasi admin |
| Peran tambahan? | Enum `admin_role` | `owner`, `editor`, `cashier` |

### Migrasi 0207: kinerja admin

Tanpa perubahan perilaku. Kebijakan RLS yang memanggil `is_admin()`, `admin_role_is(...)` atau `auth.uid()` ditulis ulang ke bentuk `(select ...)` agar dihitung sekali per pernyataan. Indeks baru: `orders(submitted_at desc)`, `products(updated_at desc)`, `order_items(product_id)`, `notification_log(order_id, sent_at desc)`, `events(type, occurred_at desc)`. Dua fungsi agregasi untuk dasbor (lihat tabel fungsi).
