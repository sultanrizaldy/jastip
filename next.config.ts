import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseHost = supabaseUrl ? new URL(supabaseUrl).host : undefined;

// Penyimpanan S3/R2 (opsional, STORAGE_DRIVER=s3): host publik untuk gambar, host S3 untuk unggah langsung.
const storageBase = process.env.NEXT_PUBLIC_STORAGE_BASE_URL;
const storageHost = storageBase ? new URL(storageBase).host : undefined;
const s3Endpoint = process.env.S3_ENDPOINT;
const s3Host = s3Endpoint ? new URL(s3Endpoint).host : undefined;

const isDev = process.env.NODE_ENV !== "production";

// CSP dasar F0 (docs/SECURITY.md bagian 7). Nonce per-request menyusul bersama middleware di F1.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://va.vercel-scripts.com`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${supabaseHost ? ` https://${supabaseHost}` : ""}${storageHost ? ` https://${storageHost}` : ""} https://lh3.googleusercontent.com`,
  "font-src 'self'",
  `connect-src 'self'${supabaseHost ? ` https://${supabaseHost}` : ""}${s3Host ? ` https://${s3Host}` : ""} https://vitals.vercel-insights.com`,
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  experimental: {
    // Berpindah halaman dan tombol Kembali memakai hasil render 30 detik terakhir, jadi tidak menunggu server
    // lagi. Aksi admin yang berhasil memanggil `refresh()` (lihat src/lib/actions/done.ts), yang membuang
    // salinan ini, jadi daftar tidak pernah tertinggal setelah kamu menyimpan sesuatu.
    staleTimes: { dynamic: 30, static: 180 },
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      ...(supabaseHost ? [{ protocol: "https" as const, hostname: supabaseHost }] : []),
      ...(storageHost ? [{ protocol: "https" as const, hostname: storageHost }] : []),
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Kamera hanya di admin untuk unggah foto.
      {
        source: "/admin/:path*",
        headers: [
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
