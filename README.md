# Jastip Premium — Static Site

> **Jastip Premium v2 (Next.js + Supabase) sedang dibangun.** Rencana lengkap ada di [`docs/`](./docs/README.md). Situs lama (v1) sudah dipindahkan ke [`legacy/`](./legacy/README.md) dan dibiarkan sebagai referensi.

## Mulai (v2)

```bash
pnpm install
cp .env.example .env.local   # isi nilainya
pnpm dev                     # http://localhost:3000
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

Uji e2e (Playwright, 375 px dan 1440 px): `pnpm e2e`. Di container yang sudah punya Chromium, set `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium`.

---

README di bawah menjelaskan situs lama (v1). Path `index.html` kini ada di `legacy/index.html`.


Website katalog jastip (jasa titip) Jakarta Premium Outlet.
Live: https://jastippremium.netlify.app

## Struktur

- `index.html` — seluruh situs dalam satu file (CSS + JS inline, data produk di `allProducts`)

## Cara Update

1. Edit `index.html` (atau ganti dengan versi terbaru dari Netlify drag-and-drop).
2. Commit & push ke `main`:

   ```bash
   git add index.html
   git commit -m "update katalog"
   git push origin main
   ```

3. Netlify auto-deploy. Cek status di https://app.netlify.com/projects/jastippremium

## Catatan

- Foto produk dimuat dari URL eksternal (bukan file di repo ini).
- Tidak ada build step — Netlify publish langsung file di root.
- Repo lama `jastippremium` (scaffold Astro + Sanity) sengaja dibiarkan terpisah.
