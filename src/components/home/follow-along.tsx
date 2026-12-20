import { Polaroid } from "@/components/brand/polaroid";
import { ProductImage } from "@/components/catalog/product-image";
import { IconInstagram, IconTikTok } from "@/components/ui/icons";
import type { ProductCardData } from "@/lib/queries/products";
import type { PublicSettings } from "@/lib/queries/settings";

/** Dua panel sosial (DESIGN 5.1 #11). Handle kosong menyembunyikan panelnya; handle contoh diberi label. */
export function FollowAlong({
  social,
  photos,
}: {
  social: PublicSettings["social"];
  photos: ProductCardData[];
}) {
  const panels = [
    {
      key: "instagram",
      name: "Instagram",
      handle: social.instagram,
      Icon: IconInstagram,
      cls: "bg-blush text-ink",
      base: "https://instagram.com/",
      copy: "Ikuti kabar barang baru dan sisa stok.",
    },
    {
      key: "tiktok",
      name: "TikTok",
      handle: social.tiktok,
      Icon: IconTikTok,
      cls: "bg-ink text-white",
      base: "https://tiktok.com/@",
      copy: "Lihat haul dan unboxing terbaru.",
    },
  ].filter((p) => p.handle);
  if (panels.length === 0) return null;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {panels.map(({ key, name, handle, Icon, cls, base, copy }, i) => {
        const ph = photos.slice(i * 2, i * 2 + 2).filter((p) => p.cover);
        const inner = (
          <>
            <div className="max-w-[18rem]">
              <Icon size={28} />
              <h3 className="font-display mt-4 text-[40px] leading-none font-semibold italic">
                {name}
              </h3>
              <p className="mt-2 text-[14px] opacity-80">{copy}</p>
              <p className="mt-5 text-[13px] font-bold tracking-[0.1em] uppercase">
                @{handle}
                {social.is_placeholder ? (
                  <span className="ml-2 font-normal opacity-70">(contoh)</span>
                ) : null}
              </p>
            </div>
            <div className="relative hidden h-full min-h-[200px] w-[44%] md:block">
              {ph.map((p, k) => (
                <Polaroid
                  key={p.id}
                  rotate={k === 0 ? -6 : 5}
                  className={`absolute w-[58%] ${k === 0 ? "top-0 left-0" : "right-0 bottom-0"}`}
                >
                  <div className="relative aspect-[4/5]">
                    <ProductImage path={p.cover!.path} alt="" sizes="20vw" />
                  </div>
                </Polaroid>
              ))}
            </div>
          </>
        );
        const wrap = `${cls} flex min-h-[260px] items-center justify-between gap-6 rounded-lg p-7 md:p-9`;
        return social.is_placeholder ? (
          <div key={key} className={wrap}>
            {inner}
          </div>
        ) : (
          <a
            key={key}
            href={`${base}${handle}`}
            target="_blank"
            rel="noopener noreferrer"
            className={wrap}
          >
            {inner}
          </a>
        );
      })}
    </div>
  );
}
