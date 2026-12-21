import { Polaroid } from "@/components/brand/polaroid";
import { ProductImage } from "@/components/catalog/product-image";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { PromoBanner } from "@/lib/marketing/types";
import { CountdownBoxes } from "./countdown";
import { AccentHeadline, BG } from "./hero-slide";

/** Sisipan di antara section beranda (MARKETING 3.3). Hitung mundur hanya untuk banner `countdown`. */
export function PromoBannerView({ banner }: { banner: PromoBanner }) {
  const bg = BG[banner.bg];
  return (
    <section className="mx-auto max-w-[1440px] px-[var(--gutter)] py-6 md:py-10">
      <div
        className={cn(
          "grid items-center gap-6 rounded-[28px] p-6 md:grid-cols-[1.2fr_1fr] md:gap-10 md:rounded-[44px] md:p-12",
          bg.surface,
        )}
      >
        <div>
          <AccentHeadline
            text={banner.title}
            accent={banner.accentWord}
            className="font-display text-[34px] leading-[0.98] font-semibold [text-wrap:balance] md:text-[52px]"
            accentClass={bg.accent}
          />
          {banner.body ? (
            <p className="mt-4 max-w-[32rem] text-[15px] leading-relaxed">{banner.body}</p>
          ) : null}
          {banner.kind === "countdown" && banner.countdownTo ? (
            <CountdownBoxes to={banner.countdownTo} className="mt-6" />
          ) : null}
          {banner.ctaLabel && banner.ctaHref ? (
            <div className="mt-6">
              <ButtonLink
                href={banner.ctaHref}
                variant={bg.dark ? "onDark" : "primary"}
                data-track="banner_click"
                data-track-module="banner"
                data-track-id={banner.id}
              >
                {banner.ctaLabel}
              </ButtonLink>
            </div>
          ) : null}
        </div>
        {banner.imagePath ? (
          <Polaroid rotate={4} className="mx-auto w-[58%] max-w-[260px]">
            <div className="relative aspect-[4/5]">
              <ProductImage
                path={banner.imagePath}
                bucket="marketing-assets"
                alt=""
                sizes="260px"
              />
            </div>
          </Polaroid>
        ) : null}
      </div>
    </section>
  );
}
