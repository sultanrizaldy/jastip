# Model Data (draf)

Skema Postgres di Supabase. Semua tabel memakai `id uuid default gen_random_uuid()`, `created_at`, dan `updated_at`.

## Tabel

### `brands`
`name`, `slug` (unik), `logo_url?`, `tenant_note?` (lokasi di JPO), `is_featured bool`, `sort_order`.

### `categories`
`name`, `slug` (unik), `sort_order`. Contoh: Sepatu, Baju, Tas, Parfum.

### `products`
| Kolom | Tipe | Catatan |
|---|---|---|
| `name` | text | |
| `slug` | text unik | dibuat dari brand + nama |
| `brand_id` | fk | |
| `category_id` | fk | |
| `description` | text? | |
| `store_price` | int | harga normal di toko (rupiah) |
| `store_sale_price` | int? | harga diskon toko |
| `fee` | int | fee jastip |
| `selling_price` | int | harga akhir ke pembeli (disimpan, bukan dihitung ulang) |
| `status` | enum | `draft`, `available`, `sold_out`, `hidden` |
| `source_url` | text? | link produk di toko |
| `published_at` | timestamptz? | untuk urutan "terbaru" |
| `search` | tsvector | generated dari name, brand, kategori |

Indeks: `(status, published_at desc)`, `(brand_id)`, `(category_id)`, GIN pada `search`, GIN trigram pada `name`.

### `product_variants`
`product_id`, `label` (mis. "42", "M"), `is_available bool`, `stock int?` (opsional, lihat pertanyaan terbuka), `sort_order`.

### `product_images`
`product_id`, `storage_path`, `width`, `height`, `blur_data_url`, `sort_order`. Foto pertama jadi cover.

### `admins`
`user_id` (fk ke `auth.users`), `role` (`owner` | `editor`).

### `testimonials` (V1.1)
`author`, `body`, `rating`, `image_path?`, `is_published`.

### `wa_clicks` (V1.1, opsional)
`product_id?`, `source` (`product` | `wishlist`), `created_at`. Tanpa data pribadi.

## Aturan RLS

- `products`, `product_variants`, `product_images`, `brands`, `categories`: anon boleh `SELECT` hanya jika produk `available` atau `sold_out`.
- Semua tulis: hanya user yang ada di `admins`.
- Bucket `product-images`: baca publik, tulis hanya admin.

## Catatan

- Harga disimpan sebagai integer rupiah. Tampilan diformat di `lib/format.ts`.
- `selling_price` diisi dari form dengan saran otomatis (`store_sale_price ?? store_price + fee`), tetapi bisa ditimpa admin.
