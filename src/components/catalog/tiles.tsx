import Link from "next/link";
import { cn } from "@/lib/cn";
import { IconArrowRight } from "@/components/ui/icons";
import { ProductImage } from "./product-image";

/** Ubin kategori: foto penuh, nama serif miring, jumlah barang. */
export function CategoryTile({
  name,
  href,
  count,
  imagePath,
  className,
}: {
  name: string;
  href: string;
  count?: number;
  imagePath?: string | null;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group bg-lav relative block aspect-[4/5] overflow-hidden rounded-md",
        className,
      )}
    >
      {imagePath ? (
        <ProductImage
          path={imagePath}
          alt=""
          sizes="(min-width: 1024px) 22vw, 46vw"
          className="object-cover transition-transform duration-[600ms] ease-[var(--ease-out)] motion-safe:group-hover:scale-105"
        />
      ) : null}
      {/* Satu-satunya gradien yang diizinkan: lapisan gelap tipis agar teks putih terbaca. */}
      <span
        aria-hidden="true"
        className="from-ink/55 absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t to-transparent"
      />
      <span className="absolute inset-x-4 bottom-4 text-white">
        <span className="font-display block text-[34px] leading-none font-semibold italic md:text-[40px]">
          {name}
        </span>
        {typeof count === "number" ? (
          <span className="mt-1 block text-[12px] opacity-90">{count} items</span>
        ) : null}
      </span>
    </Link>
  );
}

/** Ubin "Shop all": latar blush, panah dalam lingkaran. */
export function ShopAllTile({
  href,
  count,
  className,
}: {
  href: string;
  count?: number;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group bg-blush flex aspect-[4/5] flex-col justify-between rounded-md p-5",
        className,
      )}
    >
      <span className="border-ink grid size-11 place-items-center rounded-full border transition-transform duration-[var(--dur-base)] group-hover:translate-x-1 motion-reduce:transform-none">
        <IconArrowRight size={18} />
      </span>
      <span>
        <span className="font-display block text-[34px] leading-none font-semibold md:text-[40px]">
          Shop all
        </span>
        {typeof count === "number" ? (
          <span className="mt-1 block text-[13px]">{count} items</span>
        ) : null}
      </span>
    </Link>
  );
}

/** Kartu langkah: nomor serif miring raspberry, judul, penjelasan. */
export function StepCard({
  n,
  title,
  children,
  className,
}: {
  n: number;
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "border-line-strong flex flex-col gap-3 rounded-md border bg-white p-6",
        className,
      )}
    >
      <span className="font-display text-rasp text-[56px] leading-none font-semibold italic">
        {n}
      </span>
      <h3 className="font-display text-[26px] leading-tight font-semibold">{title}</h3>
      <p className="text-ink-soft text-[14px] leading-relaxed">{children}</p>
    </div>
  );
}
