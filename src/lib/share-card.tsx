import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { savingsLabel } from "@/components/catalog/price";
import { formatRupiah } from "@/lib/format";
import { storageUrl } from "@/lib/images";
import type { ProductDetail } from "@/lib/queries/products";

/** Kartu share otomatis (DESIGN 5.6, MARKETING 3.7). Tidak mencetak handle atau tanggal. */
export type ShareFormat = "story" | "feed" | "og";

export const SHARE_SIZES: Record<ShareFormat, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  feed: { width: 1080, height: 1350 },
  og: { width: 1200, height: 630 },
};

export function parseShareFormat(v: string | null): ShareFormat {
  return v === "story" || v === "feed" ? v : "og";
}

const FONT_DIR = path.join(process.cwd(), "src/assets/fonts");
let fontCache: Promise<
  { name: string; data: Buffer; weight: 400 | 500 | 600 | 700; style: "normal" }[]
> | null = null;
export function loadFonts() {
  fontCache ??= Promise.all([
    readFile(path.join(FONT_DIR, "cormorant-600.ttf")),
    readFile(path.join(FONT_DIR, "hanken-500.ttf")),
    readFile(path.join(FONT_DIR, "hanken-700.ttf")),
    readFile(path.join(FONT_DIR, "reenie-400.ttf")),
  ]).then(([cor, h5, h7, ree]) => [
    { name: "Cormorant", data: cor, weight: 600 as const, style: "normal" as const },
    { name: "Hanken", data: h5, weight: 500 as const, style: "normal" as const },
    { name: "Hanken", data: h7, weight: 700 as const, style: "normal" as const },
    { name: "Reenie", data: ree, weight: 400 as const, style: "normal" as const },
  ]);
  return fontCache;
}

/**
 * Foto produk sebagai data URI JPEG. Satori tidak membaca WebP, jadi semua foto dirender ulang
 * dengan sharp. Path dari database dibentuk lewat storageUrl (host Supabase saja), bukan URL bebas.
 */
export async function loadPhoto(
  photoPath: string,
  box: { width: number; height: number },
): Promise<string | null> {
  try {
    let input: Buffer;
    if (photoPath.startsWith("/")) {
      // Berkas lokal (mode contoh). Dibatasi ke folder public/dev.
      if (!/^\/dev\/[\w.-]+$/.test(photoPath)) return null;
      input = await readFile(path.join(process.cwd(), "public", photoPath));
    } else {
      const res = await fetch(storageUrl(photoPath), { signal: AbortSignal.timeout(8000) });
      if (!res.ok) return null;
      input = Buffer.from(await res.arrayBuffer());
    }
    const jpeg = await sharp(input)
      .resize(box.width, box.height, { fit: "cover", position: "attention" })
      .jpeg({ quality: 82 })
      .toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  } catch {
    return null;
  }
}

const COLOR = {
  ink: "#151013",
  bone: "#F4F0ED",
  blush: "#F4CFD8",
  rasp: "#C4185F",
  white: "#FFFFFF",
  muted: "#5A4E54",
};

function Save({ label, dark }: { label: string; dark?: boolean }) {
  return (
    <div
      style={{
        display: "flex",
        background: COLOR.rasp,
        color: COLOR.white,
        borderRadius: 999,
        padding: dark ? "14px 30px" : "10px 22px",
        fontSize: dark ? 34 : 26,
        fontWeight: 700,
        fontFamily: "Hanken",
      }}
    >
      {label}
    </div>
  );
}

export function ShareCard({
  format,
  product,
  photo,
}: {
  format: ShareFormat;
  product: ProductDetail;
  photo: string | null;
}) {
  const { width, height } = SHARE_SIZES[format];
  const price = formatRupiah(product.price.effective);
  const save = savingsLabel(product.price);
  const brand = product.brand.name.toUpperCase();
  const photoNode = photo ? (
    // eslint-disable-next-line @next/next/no-img-element -- Satori (next/og) menggambar <img>, bukan next/image.
    <img src={photo} alt="" width="100%" height="100%" style={{ objectFit: "cover" }} />
  ) : (
    <div style={{ display: "flex", width: "100%", height: "100%", background: COLOR.blush }} />
  );

  if (format === "story") {
    const photoH = 1440;
    return (
      <div
        style={{ display: "flex", flexDirection: "column", width, height, background: COLOR.ink }}
      >
        <div style={{ display: "flex", position: "relative", width, height: photoH }}>
          {photoNode}
          <div
            style={{
              position: "absolute",
              top: 56,
              left: 64,
              display: "flex",
              fontFamily: "Reenie",
              fontSize: 84,
              color: COLOR.white,
              transform: "rotate(-5deg)",
            }}
          >
            link di bio ↑
          </div>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            flex: 1,
            justifyContent: "center",
            padding: "0 64px",
            color: COLOR.white,
            gap: 14,
          }}
        >
          <div
            style={{
              display: "flex",
              fontFamily: "Hanken",
              fontWeight: 700,
              fontSize: 30,
              letterSpacing: 6,
              color: COLOR.blush,
            }}
          >
            {brand}
          </div>
          <div
            style={{
              display: "flex",
              fontFamily: "Cormorant",
              fontWeight: 600,
              fontSize: 84,
              lineHeight: 1,
            }}
          >
            {product.name}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 24, marginTop: 8 }}>
            <div
              style={{ display: "flex", fontFamily: "Cormorant", fontWeight: 600, fontSize: 76 }}
            >
              {price}
            </div>
            {save ? <Save label={save} dark /> : null}
          </div>
        </div>
      </div>
    );
  }

  if (format === "feed") {
    return (
      <div style={{ display: "flex", position: "relative", width, height, background: COLOR.ink }}>
        {photoNode}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            display: "flex",
            flexDirection: "column",
            gap: 10,
            padding: "160px 56px 56px",
            color: COLOR.white,
            background: "linear-gradient(to top, rgba(21,16,19,0.92), rgba(21,16,19,0))",
          }}
        >
          <div
            style={{
              display: "flex",
              fontFamily: "Hanken",
              fontWeight: 700,
              fontSize: 26,
              letterSpacing: 6,
              color: COLOR.blush,
            }}
          >
            {brand}
          </div>
          <div
            style={{
              display: "flex",
              fontFamily: "Cormorant",
              fontWeight: 600,
              fontSize: 80,
              lineHeight: 1,
            }}
          >
            {product.name}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
            <div
              style={{ display: "flex", fontFamily: "Cormorant", fontWeight: 600, fontSize: 68 }}
            >
              {price}
            </div>
            {save ? <Save label={save} /> : null}
          </div>
        </div>
      </div>
    );
  }

  // Link preview 1200x630: foto kiri, teks kanan, latar bone.
  return (
    <div style={{ display: "flex", width, height, background: COLOR.bone }}>
      <div style={{ display: "flex", width: 630, height }}>{photoNode}</div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          flex: 1,
          padding: "0 56px",
          gap: 14,
          color: COLOR.ink,
        }}
      >
        <div
          style={{
            display: "flex",
            fontFamily: "Hanken",
            fontWeight: 700,
            fontSize: 24,
            letterSpacing: 5,
            color: COLOR.rasp,
          }}
        >
          {brand}
        </div>
        <div
          style={{
            display: "flex",
            fontFamily: "Cormorant",
            fontWeight: 600,
            fontSize: 64,
            lineHeight: 1,
          }}
        >
          {product.name}
        </div>
        <div style={{ display: "flex", fontFamily: "Cormorant", fontWeight: 600, fontSize: 56 }}>
          {price}
        </div>
        {save ? <Save label={save} /> : null}
        <div
          style={{
            display: "flex",
            fontFamily: "Hanken",
            fontWeight: 700,
            fontSize: 22,
            letterSpacing: 5,
            marginTop: 18,
          }}
        >
          JASTIP PREMIUM
        </div>
      </div>
    </div>
  );
}
