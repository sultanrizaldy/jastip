-- Seed data (DATA_MODEL 12). Safe to run on every fresh database.
-- Sample products are NOT seeded here; staging and previews get them from import:sheet.

insert into public.categories (name, slug, sort_order) values
  ('Sneakers', 'sneakers', 1),
  ('Slippers', 'slippers', 2),
  ('Bags',     'bags',     3),
  ('Baju',     'baju',     4),
  ('Dompet',   'dompet',   5)
on conflict (slug) do nothing;

insert into public.tags (name, slug, kind) values
  ('New',       'new',       'badge'),
  ('Restock',   'restock',   'badge'),
  ('Pre-order', 'pre-order', 'badge'),
  ('Last call', 'last-call', 'badge')
on conflict (slug) do nothing;

-- Placeholder values are marked contoh/placeholder until the owner provides real ones.
insert into public.settings (key, value) values
  ('public.store', '{"name": "Jastip Premium", "address": "Jakarta Premium Outlet, Alam Sutera, Tangerang Selatan", "maps_url": null, "hours": null}'),
  ('public.whatsapp', '{"number": "6285121804117", "channel_url": null, "greeting": "Halo Jastip Premium, aku mau titip barang:"}'),
  ('public.social', '{"instagram": "@handle.kamu", "tiktok": "@handle.kamu", "is_placeholder": true}'),
  ('public.trust_points', '[
    {"title": "Cek stok dulu", "subtitle": "Kami cek barangnya di toko sebelum kamu bayar"},
    {"title": "Bayar setelah stok pasti", "subtitle": "Transfer atau QRIS, setelah kami konfirmasi"},
    {"title": "Langsung dari JPO", "subtitle": "Dibeli di Jakarta Premium Outlet"}
  ]'),
  ('public.cart', '{"fee_note": "Harga final dikonfirmasi admin setelah cek stok.", "estimate_disclaimer": "Total ini estimasi."}')
on conflict (key) do nothing;
