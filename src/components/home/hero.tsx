import { HandNote } from "@/components/brand/hand-note";
import { Polaroid } from "@/components/brand/polaroid";
import { Ring } from "@/components/brand/ring";
import { Sticker } from "@/components/brand/sticker";
import { ProductImage } from "@/components/catalog/product-image";
import { ButtonLink } from "@/components/ui/button";
import type { ProductCardData } from "@/lib/queries/products";

/**
 * Hero template A (kolase kampanye). Isi dari data: produk unggulan dan diskon terbesar yang tayang.
 * Slide berganti dan editor hero ada di F2 (E2.x); F1 menampilkan satu kampanye bawaan.
 */
export function Hero({
  products,
  maxDiscount,
}: {
  products: ProductCardData[];
  maxDiscount: number | null;
}) {
  const [a, b, c] = products;
  return (
    <section className="overflow-hidden">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-[var(--gutter)] py-10 md:grid-cols-[1.05fr_1fr] md:items-center md:gap-8 md:py-16">
        <div>
          <p className="text-rasp mb-4 text-[11px] font-bold tracking-[0.14em] uppercase">
            JPO Alam Sutera · Jasa titip
          </p>
          <h1 className="font-display text-[56px] leading-[0.92] font-semibold md:text-[104px] md:leading-[0.9]">
            Titip dari <i className="text-rasp">Outlet</i>, sampai rumah
          </h1>
          <p className="text-ink-soft mt-6 max-w-[34rem] text-[16px] leading-relaxed md:text-[18px]">
            Pilih barangnya, kirim Titipan, kami cek stok di toko. Bayar setelah stok pasti.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/katalog?sort=save" size="lg">
              Shop sale
            </ButtonLink>
            <ButtonLink href="/katalog?sort=new" variant="outline" size="lg">
              New in
            </ButtonLink>
          </div>
        </div>
        <div className="relative mx-auto aspect-[5/6] w-full max-w-[560px]">
          {[
            { p: a, cls: "left-[2%] top-[4%] w-[52%]", rot: -5 },
            { p: b, cls: "right-[0%] top-[16%] w-[46%]", rot: 4 },
            { p: c, cls: "left-[24%] bottom-[0%] w-[46%]", rot: -2 },
          ].map(({ p, cls, rot }, i) =>
            p?.cover ? (
              <Polaroid key={p.id} rotate={rot} className={`absolute ${cls}`}>
                <div className="relative aspect-[4/5]">
                  <ProductImage
                    path={p.cover.path}
                    blur={p.cover.blur}
                    alt={`${p.brand.name} ${p.name}`}
                    sizes="(min-width: 768px) 28vw, 50vw"
                    priority={i === 0}
                  />
                  {i === 0 ? (
                    <Ring box={{ x: 18, y: 38, w: 64, h: 30 }} className="text-white" />
                  ) : null}
                </div>
              </Polaroid>
            ) : null,
          )}
          <HandNote text="Bonus: cek stok dulu" className="top-[2%] right-[6%]" />
          {maxDiscount ? (
            <Sticker
              value={`${maxDiscount}%`}
              label={`Diskon toko sampai ${maxDiscount} persen`}
              size={112}
              className="absolute right-[2%] bottom-[8%]"
            />
          ) : null}
        </div>
      </div>
    </section>
  );
}
