import { HandNote } from "@/components/brand/hand-note";
import { Polaroid } from "@/components/brand/polaroid";
import { Ring } from "@/components/brand/ring";
import { Sticker } from "@/components/brand/sticker";
import { PriceBlock } from "@/components/catalog/price";
import { ProductImage } from "@/components/catalog/product-image";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { HeroSlide, MarketingBg } from "@/lib/marketing/types";
import type { ProductCardData } from "@/lib/queries/products";

export const BG: Record<MarketingBg, { surface: string; accent: string; dark: boolean }> = {
  blush: { surface: "bg-blush text-ink", accent: "text-rasp", dark: false },
  lav: { surface: "bg-lav text-ink", accent: "text-rasp", dark: false },
  butter: { surface: "bg-butter text-ink", accent: "text-rasp", dark: false },
  ink: { surface: "bg-ink text-white", accent: "text-blush", dark: true },
  rasp: { surface: "bg-rasp text-white", accent: "text-butter", dark: true },
};

/** Judul dengan satu kata miring. `accentWord` harus ada di judul (dijamin basis data). */
export function AccentHeadline({
  text,
  accent,
  className,
  accentClass,
  as: Tag = "h2",
}: {
  text: string;
  accent: string | null;
  className?: string;
  accentClass: string;
  /** Slide dan banner memakai h2; halaman punya satu h1 (sr-only) di luar carousel. */
  as?: "h1" | "h2";
}) {
  const at = accent ? text.indexOf(accent) : -1;
  return (
    <Tag className={className}>
      {at >= 0 && accent ? (
        <>
          {text.slice(0, at)}
          <i className={accentClass}>{accent}</i>
          {text.slice(at + accent.length)}
        </>
      ) : (
        text
      )}
    </Tag>
  );
}

const H1 =
  "font-display text-[52px] leading-[0.92] font-semibold md:text-[96px] md:leading-[0.9] [text-wrap:balance]";

function Copy({ slide }: { slide: HeroSlide }) {
  const bg = BG[slide.bg];
  return (
    <div>
      {slide.eyebrow ? (
        // rasp di atas blush hanya 4.05:1; eyebrow kecil memakai warna teks dasar.
        <p className="mb-4 text-[11px] font-bold tracking-[0.14em] uppercase">{slide.eyebrow}</p>
      ) : null}
      <AccentHeadline
        text={slide.headline}
        accent={slide.accentWord}
        className={H1}
        accentClass={bg.accent}
      />
      {slide.body ? (
        <p className="mt-6 max-w-[34rem] text-[16px] leading-relaxed md:text-[18px]">
          {slide.body}
        </p>
      ) : null}
      {slide.ctaLabel && slide.ctaHref ? (
        <div className="mt-8">
          <ButtonLink
            href={slide.ctaHref}
            size="lg"
            variant={bg.dark ? "onDark" : "primary"}
            data-track="banner_click"
            data-track-module="hero"
            data-track-id={slide.id}
          >
            {slide.ctaLabel}
          </ButtonLink>
        </div>
      ) : null}
    </div>
  );
}

/** Template A: kolase kampanye. Foto polaroid miring, ring dan catatan hanya bila admin mengisinya. */
function Collage({ slide, priority }: { slide: HeroSlide; priority: boolean }) {
  const spots = [
    "left-[2%] top-[4%] w-[52%]",
    "right-[0%] top-[16%] w-[46%]",
    "left-[24%] bottom-[0%] w-[46%]",
  ];
  return (
    <div className="relative mx-auto aspect-[5/6] w-full max-w-[520px]">
      {slide.images.slice(0, 3).map((img, i) => (
        <Polaroid key={img.path + i} rotate={img.rotate} className={cn("absolute", spots[i])}>
          <div className="relative aspect-[3/4]">
            <ProductImage
              path={img.path}
              bucket="marketing-assets"
              alt=""
              sizes="(min-width: 768px) 26vw, 50vw"
              priority={priority && i === 0}
            />
            {img.ring ? (
              <Ring
                box={{
                  x: img.ring.x / 10,
                  y: img.ring.y / 10,
                  w: img.ring.w / 10,
                  h: img.ring.h / 10,
                }}
                className="text-white"
              />
            ) : null}
          </div>
        </Polaroid>
      ))}
      <HandNote text={slide.handNote} className="top-[2%] right-[6%]" />
      {slide.stickerBig ? (
        <Sticker
          value={slide.stickerBig}
          ringText={slide.stickerText ? `${slide.stickerText} •` : undefined}
          size={112}
          label={[slide.stickerText, slide.stickerBig].filter(Boolean).join(" ")}
          className="absolute right-[2%] bottom-[8%]"
        />
      ) : null}
    </div>
  );
}

/** Template B: satu produk. Nama, harga, dan hemat selalu dari data produk, tidak diketik admin. */
function Spotlight({ product, priority }: { product: ProductCardData; priority: boolean }) {
  return (
    <div className="relative mx-auto w-full max-w-[460px]">
      <Polaroid rotate={-3} className="w-[78%]">
        <div className="relative aspect-[4/5]">
          {product.cover ? (
            <ProductImage
              path={product.cover.path}
              blur={product.cover.blur}
              alt={`${product.brand.name} ${product.name}`}
              sizes="(min-width: 768px) 34vw, 70vw"
              priority={priority}
            />
          ) : null}
        </div>
      </Polaroid>
      <div className="shadow-float text-ink absolute right-0 bottom-[6%] w-[62%] rounded-[28px] bg-white p-4 md:p-5">
        <p className="text-muted text-[11px] font-bold tracking-[0.12em] uppercase">
          {product.brand.name}
        </p>
        <p className="font-display mt-1 text-[22px] leading-tight font-semibold md:text-[26px]">
          {product.name}
        </p>
        <PriceBlock price={product.price} size="sm" className="mt-3" />
      </div>
    </div>
  );
}

/** Satu slide hero. Tinggi minimum menyisakan ruang untuk tab dan panah di bawah. */
export function HeroSlideView({
  slide,
  product,
  priority,
}: {
  slide: HeroSlide;
  product: ProductCardData | null;
  priority: boolean;
}) {
  const bg = BG[slide.bg];
  const visual =
    slide.template === "collage" && slide.images.length > 0 ? (
      <Collage slide={slide} priority={priority} />
    ) : slide.template === "spotlight" && product ? (
      <Spotlight product={product} priority={priority} />
    ) : null;
  return (
    <div className={bg.surface}>
      <div
        className={cn(
          "mx-auto grid max-w-[1440px] gap-10 px-[var(--gutter)] pt-10 pb-28 md:min-h-[640px] md:items-center md:gap-8 md:pt-16 md:pb-32",
          visual ? "md:grid-cols-[1.05fr_1fr]" : "md:grid-cols-1",
        )}
      >
        <div className={visual ? "" : "md:max-w-[56rem]"}>
          <Copy slide={slide} />
        </div>
        {visual}
      </div>
    </div>
  );
}
