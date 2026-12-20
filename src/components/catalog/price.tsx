import { formatRupiah, savingsPercent } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/badge";

export interface PriceData {
  selling: number;
  effective: number;
  promoActive?: boolean;
  store: number;
  storeSale: number | null;
  fee: number;
  discountPct: number | null;
  ecommerce: number | null;
  savePct: number | null;
}

/** Teks hemat: "Save 66% vs online" bila ada pembanding, selain itu "N% off store price". Null bila tidak ada. */
export function savingsLabel(p: Pick<PriceData, "savePct" | "discountPct">): string | null {
  if (p.savePct) return `Save ${p.savePct}% vs online`;
  if (p.discountPct) return `${p.discountPct}% off store price`;
  return null;
}

/** Harga jual (serif besar), harga pembanding coret (muted), dan label hemat. */
export function PriceBlock({
  price,
  size = "lg",
  className,
}: {
  price: PriceData;
  size?: "sm" | "lg";
  className?: string;
}) {
  const strike = price.promoActive
    ? price.selling
    : price.ecommerce && price.ecommerce > price.effective
      ? price.ecommerce
      : null;
  const label = price.promoActive ? null : savingsLabel(price);
  return (
    <div className={className}>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span
          className={cn(
            "font-display font-semibold",
            size === "lg" ? "text-[44px] leading-none md:text-[64px]" : "text-[22px] leading-none",
          )}
        >
          {formatRupiah(price.effective)}
        </span>
        {strike ? (
          <s
            className={cn("text-muted", size === "lg" ? "text-[18px]" : "text-[13px]")}
            aria-label={`Harga pembanding ${formatRupiah(strike)}`}
          >
            {formatRupiah(strike)}
          </s>
        ) : null}
      </div>
      {label ? (
        <div className={size === "lg" ? "mt-3" : "mt-1.5"}>
          {size === "lg" ? (
            <Badge kind="save">{label}</Badge>
          ) : (
            <span className="text-rasp text-[12px] font-bold">{label}</span>
          )}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Rincian harga: pembanding (coret) / harga label toko / setelah diskon toko / fee jastip / "You pay".
 * Baris yang datanya tidak ada tidak ditampilkan; angka tidak pernah dikarang.
 */
export function PriceBreakdown({ price, className }: { price: PriceData; className?: string }) {
  const rows: { label: string; note?: string; value: string; strike?: boolean }[] = [];
  if (price.ecommerce)
    rows.push({ label: "E-commerce price", value: formatRupiah(price.ecommerce), strike: true });
  rows.push({
    label: "JPO store price",
    note: "Harga label di toko",
    value: formatRupiah(price.store),
  });
  if (price.storeSale !== null) {
    rows.push({
      label: "After store discount",
      note: price.discountPct ? `−${price.discountPct}% dari harga label` : undefined,
      value: formatRupiah(price.storeSale),
    });
  }
  rows.push({ label: "Jastip fee", value: formatRupiah(price.fee) });

  return (
    <section aria-label="Rincian harga" className={cn("bg-bone rounded-lg p-5 md:p-7", className)}>
      <h2 className="text-rasp text-[11px] font-bold tracking-[0.14em] uppercase">
        Price breakdown
      </h2>
      <dl className="divide-line-strong/60 mt-3 divide-y">
        {rows.map((r) => (
          <div key={r.label} className="flex items-start justify-between gap-4 py-3">
            <dt>
              <span className="text-[14px]">{r.label}</span>
              {r.note ? <span className="text-muted block text-[12px]">{r.note}</span> : null}
            </dt>
            <dd
              className={cn(
                "text-[14px] font-medium tabular-nums",
                r.strike && "text-muted line-through",
              )}
            >
              {r.value}
            </dd>
          </div>
        ))}
        <div className="flex items-end justify-between gap-4 pt-4">
          <dt className="text-[14px] font-bold">You pay</dt>
          <dd className="font-display text-[34px] leading-none font-semibold tabular-nums md:text-[40px]">
            {formatRupiah(price.effective)}
          </dd>
        </div>
      </dl>
      <p className="text-muted mt-3 text-[12px]">
        Estimasi. Total final dikonfirmasi admin setelah stok pasti.
      </p>
    </section>
  );
}

/** Kartu hemat: dua bar horizontal (Online vs Jastip). Lebar bar Jastip = harga_jual / harga_ecommerce. */
export function SavingsBars({
  selling,
  ecommerce,
  className,
}: {
  selling: number;
  ecommerce: number;
  className?: string;
}) {
  const pct = savingsPercent(selling, ecommerce);
  if (!pct) return null;
  const width = Math.max(8, Math.min(100, Math.round((selling / ecommerce) * 100)));
  return (
    <div
      className={cn("space-y-2", className)}
      role="img"
      aria-label={`Online ${formatRupiah(ecommerce)}, Jastip ${formatRupiah(selling)}, hemat ${pct} persen`}
    >
      <div>
        <div className="text-muted flex justify-between text-[12px]">
          <span>Online</span>
          <span className="tabular-nums">{formatRupiah(ecommerce)}</span>
        </div>
        <div className="rounded-pill bg-line-strong mt-1 h-2.5" />
      </div>
      <div>
        <div className="flex justify-between text-[12px] font-bold">
          <span>Jastip</span>
          <span className="tabular-nums">{formatRupiah(selling)}</span>
        </div>
        <div className="rounded-pill bg-line mt-1 h-2.5">
          <div className="rounded-pill bg-rasp h-full" style={{ width: `${width}%` }} />
        </div>
      </div>
    </div>
  );
}
