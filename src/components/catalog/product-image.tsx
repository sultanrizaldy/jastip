import Image from "next/image";
import { storageUrl, type ImageBucket } from "@/lib/images";

/**
 * Foto produk dari path Storage. Path yang diawali "/" dianggap berkas lokal (galeri dev, placeholder).
 * Selalu memakai `sizes` dan `alt` yang bermakna.
 */
export function ProductImage({
  path,
  blur,
  alt,
  sizes,
  priority,
  className,
  bucket,
}: {
  path: string;
  blur?: string | null;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
  /** Default `product-images`; konten marketing memakai `marketing-assets`. */
  bucket?: ImageBucket;
}) {
  const local = path.startsWith("/");
  const src = local ? path : storageUrl(path, bucket);
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized={local && path.endsWith(".svg")}
      placeholder={blur ? "blur" : "empty"}
      blurDataURL={blur ?? undefined}
      className={className ?? "object-cover"}
    />
  );
}
