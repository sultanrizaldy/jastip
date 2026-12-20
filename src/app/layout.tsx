import type { Metadata, Viewport } from "next";
import { Cormorant, Hanken_Grotesk, Reenie_Beanie } from "next/font/google";
import { DeferredTelemetry } from "@/components/site/deferred-telemetry";
import { OfflineBanner } from "@/components/states/offline-banner";
import { Toaster } from "@/components/ui/toast";
import "@/styles/globals.css";

const cormorant = Cormorant({
  subsets: ["latin"],
  weight: ["600"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-cormorant",
});

const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-hanken",
});

const reenie = Reenie_Beanie({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--font-reenie",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Jastip Premium", template: "%s | Jastip Premium" },
  description:
    "Jasa titip Jakarta Premium Outlet. Pilih barangnya, kirim Titipan, kami cek stok di toko.",
};

export const viewport: Viewport = {
  themeColor: "#f4f0ed",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${cormorant.variable} ${hanken.variable} ${reenie.variable}`}>
      <body>
        {children}
        <Toaster />
        <OfflineBanner />
        <DeferredTelemetry />
      </body>
    </html>
  );
}
