import { notFound } from "next/navigation";
import { GalleryClient } from "./gallery-client";

export const metadata = { title: "Galeri komponen", robots: { index: false, follow: false } };

/**
 * Galeri komponen untuk pengembangan dan uji visual/aksesibilitas.
 * Hanya tersedia di dev, atau bila JASTIP_GALLERY=1 (dipakai uji e2e). Tidak pernah di produksi.
 */
export default function ComponentGalleryPage() {
  if (process.env.NODE_ENV === "production" && process.env.JASTIP_GALLERY !== "1") notFound();
  return <GalleryClient />;
}
