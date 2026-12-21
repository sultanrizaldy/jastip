import { ProductImage } from "@/components/catalog/product-image";
import { ButtonLink } from "@/components/ui/button";
import { IconCheck, IconClock, IconWarn, IconWhatsApp } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import {
  BUYER_STEPS,
  FULFILLMENT_LABEL,
  ITEM_LABEL,
  STATUS_LABEL,
  buyerCanCancel,
  buyerCanUploadProof,
  buyerStepIndex,
  type ItemState,
  type OrderStatus,
} from "@/lib/orders/status";
import type { BuyerOrder } from "@/lib/orders/types";
import type { PaymentInstructions } from "@/lib/queries/orders";
import { buildWaUrl } from "@/lib/whatsapp";
import { CancelOrder, CopyButton, PrintButton, ProofUpload } from "./order-client";

const dateFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  timeZone: "Asia/Jakarta",
});
const dateTimeFmt = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

const STATUS_CHIP: Record<OrderStatus, string> = {
  submitted: "border-line-strong bg-bone text-ink border",
  stock_checked: "border-line-strong bg-bone text-ink border",
  partially_confirmed: "bg-butter text-ink",
  awaiting_payment: "bg-blush text-ink",
  paid: "bg-lav text-ink",
  purchased: "bg-lav text-ink",
  packed: "bg-lav text-ink",
  ready: "bg-ink text-white",
  delivered: "bg-ink text-white",
  completed: "border-line-strong bg-bone text-ink border",
  cancelled: "border-line-strong bg-bone text-muted border",
  rejected: "border-line-strong bg-bone text-muted border",
};

const ITEM_CHIP: Record<ItemState, string> = {
  pending: "border-line-strong bg-bone text-ink border",
  confirmed: "bg-ink text-white",
  price_changed: "bg-butter text-ink",
  unavailable: "border-line-strong bg-bone text-muted border",
  purchased: "bg-blush text-ink",
  cancelled: "border-line-strong bg-bone text-muted border",
};

const pillBase =
  "rounded-pill inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] leading-none font-bold tracking-[0.12em] whitespace-nowrap uppercase";

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <h2 className="text-[11px] font-bold tracking-[0.14em] uppercase">{children}</h2>;
}

function Timeline({ index }: { index: number }) {
  return (
    <ol className="mt-4" aria-label="Progres pesanan">
      {BUYER_STEPS.map((s, i) => {
        const state = i < index ? "done" : i === index ? "now" : "todo";
        const last = i === BUYER_STEPS.length - 1;
        return (
          <li
            key={s.label}
            className={cn("relative flex gap-3.5", !last && "pb-[18px]")}
            aria-current={state === "now" ? "step" : undefined}
          >
            <span
              aria-hidden="true"
              className={cn(
                "z-[1] grid size-[26px] shrink-0 place-items-center rounded-full",
                state === "done" && "bg-ink text-white",
                state === "now" && "bg-rasp ring-blush ring-[5px]",
                state === "todo" && "border-line-strong border-[1.5px] bg-white",
              )}
            >
              {state === "done" ? (
                <IconCheck size={14} />
              ) : state === "now" ? (
                <span className="size-2 rounded-full bg-white" />
              ) : null}
            </span>
            {!last ? (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-[30px] -bottom-1.5 left-[12px] w-0.5",
                  state === "done" ? "bg-ink" : "bg-line-strong",
                )}
              />
            ) : null}
            <span className="pt-0.5">
              <span
                className={cn(
                  "block text-[14px]",
                  state === "now" ? "font-bold" : "font-semibold",
                  state === "todo" && "text-muted",
                )}
              >
                {s.label}
              </span>
              {s.sub ? <span className="text-muted block text-[12px]">{s.sub}</span> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Items({ order }: { order: BuyerOrder }) {
  return (
    <ul className="divide-line border-line mt-3 divide-y border-t">
      {order.items.map((i) => {
        const changed = i.state === "price_changed" && i.confirmedUnitPrice !== null;
        const unit = i.confirmedUnitPrice ?? i.unitPrice;
        return (
          <li
            key={i.id}
            className="grid grid-cols-[64px_minmax(0,1fr)_auto] items-start gap-3.5 py-3.5"
          >
            <span className="bg-bone relative block aspect-square overflow-hidden rounded-[16px]">
              {i.imagePath ? (
                <ProductImage path={i.imagePath} alt={`${i.brand} ${i.name}`} sizes="64px" />
              ) : null}
            </span>
            <div className="min-w-0">
              <p className="text-muted text-[11px] font-bold tracking-[0.14em] uppercase">
                {i.brand}
              </p>
              <p className="mt-0.5 text-[15px] font-bold">{i.name}</p>
              <p className="text-muted mt-0.5 text-[12px]">
                {[i.color, i.size ? `ukuran ${i.size}` : null, `${i.qty}×`]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              <span className={cn(pillBase, "mt-2", ITEM_CHIP[i.state])}>
                {i.state === "confirmed" || i.state === "purchased" ? (
                  <IconCheck size={12} />
                ) : null}
                {i.state === "price_changed" || i.state === "unavailable" ? (
                  <IconWarn size={12} />
                ) : null}
                {ITEM_LABEL[i.state]}
              </span>
            </div>
            <div className="text-right">
              <p
                className={cn(
                  "text-[14px] font-bold tabular-nums",
                  i.state === "unavailable" && "text-muted line-through",
                )}
              >
                {formatRupiah(unit)}
              </p>
              {changed ? (
                <p className="text-muted text-[12px] tabular-nums line-through">
                  {formatRupiah(i.unitPrice)}
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function PayBlock({ order, pay }: { order: BuyerOrder; pay: PaymentInstructions }) {
  const submitted = order.payments.filter((p) => p.state === "submitted");
  const lastRejected = [...order.payments].reverse().find((p) => p.state === "rejected");
  const open = buyerCanUploadProof(order.status, order.paymentState);
  const remaining = Math.max(0, order.due - order.paid);
  const partial = order.paymentState === "partial";
  return (
    <section aria-label="Pembayaran" className="mt-6">
      <div className="bg-blush rounded-[22px] p-[18px]">
        <p className="text-muted text-[11px] font-bold tracking-[0.14em] uppercase">
          {partial ? "Sisa pelunasan" : "Total yang dibayar"}
        </p>
        <p className="font-display mt-1 text-[40px] leading-[1.05] font-semibold tabular-nums">
          {formatRupiah(partial ? remaining : order.due)}
        </p>
        {partial ? (
          <dl className="mt-2 space-y-1 text-[13px]">
            <div className="flex justify-between">
              <dt>Total</dt>
              <dd className="tabular-nums">{formatRupiah(order.due)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>DP diterima</dt>
              <dd className="tabular-nums">−{formatRupiah(order.paid)}</dd>
            </div>
          </dl>
        ) : (
          <p className="mt-1.5 text-[13px] leading-snug">
            Stok sudah dikonfirmasi admin. Transfer sesuai nominal, lalu upload buktinya di sini.
          </p>
        )}
        {order.paymentDeadline ? (
          <p className="mt-2 flex items-center gap-1.5 text-[12px] font-semibold">
            <IconClock size={14} /> Bayar sebelum{" "}
            {dateTimeFmt.format(new Date(order.paymentDeadline))}
          </p>
        ) : null}
      </div>

      {open ? (
        <>
          <div className="mt-5">
            <Eyebrow>Cara bayar</Eyebrow>
          </div>
          {pay.banks.map((b) => (
            <div
              key={b.number}
              className="border-line mt-3 flex items-center justify-between gap-3 rounded-[18px] border bg-white px-4 py-3.5"
            >
              <div>
                <p className="text-muted text-[11px] font-bold tracking-[0.14em] uppercase">
                  Transfer bank
                </p>
                <p className="mt-0.5 text-[16px] font-bold tabular-nums">
                  {b.bank} {b.number}
                </p>
                <p className="text-muted text-[12px]">a.n. {b.holder}</p>
              </div>
              <CopyButton text={b.number.replace(/\s/g, "")} />
            </div>
          ))}
          {pay.qrisPath ? (
            <div className="border-line mt-3 flex items-center gap-3.5 rounded-[18px] border bg-white p-3.5">
              <span className="bg-bone relative block size-24 shrink-0 overflow-hidden rounded-[14px]">
                <ProductImage
                  path={pay.qrisPath}
                  alt="Kode QRIS"
                  sizes="96px"
                  bucket="marketing-assets"
                />
              </span>
              <div>
                <p className="text-[14px] font-bold">Atau bayar via QRIS</p>
                <p className="text-muted mt-0.5 text-[12px] leading-snug">
                  Scan dari m-banking atau e-wallet. Nominal sesuai total.
                </p>
              </div>
            </div>
          ) : null}
          {pay.note ? <p className="text-muted mt-3 text-[13px] leading-snug">{pay.note}</p> : null}

          {submitted.length > 0 ? (
            <div className="bg-lav mt-3 flex items-start gap-3 rounded-[18px] p-3.5">
              <IconCheck size={20} />
              <div>
                <p className="text-[14px] font-bold">Bukti terkirim</p>
                <p className="text-muted text-[12px]">
                  Menunggu diperiksa admin. Biasanya dalam jam kerja.
                </p>
              </div>
            </div>
          ) : null}
          {lastRejected && submitted.length === 0 ? (
            <div
              role="status"
              className="border-rasp mt-3 rounded-[18px] border-[1.5px] bg-white p-3.5"
            >
              <p className="text-rasp flex items-center gap-2 text-[14px] font-bold">
                <IconWarn size={18} /> Bukti belum bisa diterima
              </p>
              <p className="text-muted mt-1 text-[13px] leading-snug">
                {lastRejected.rejectReason ?? "Upload ulang bukti yang jelas, atau tanya admin."}
              </p>
            </div>
          ) : null}
          <ProofUpload
            token={order.token}
            variant={lastRejected && submitted.length === 0 ? "retry" : "empty"}
          />
        </>
      ) : null}
    </section>
  );
}

/** Halaman status pesanan untuk pembeli (ORDERS 4, desain O2). Tanpa login; token ada di URL. */
export function OrderView({
  order,
  pay,
  waNumber,
}: {
  order: BuyerOrder;
  pay: PaymentInstructions;
  waNumber: string;
}) {
  const ask = (text: string) => buildWaUrl(waNumber, text);
  const hasChange = order.items.some((i) => i.state === "price_changed");
  const idx = buyerStepIndex(order.status);
  const closed = order.status === "cancelled" || order.status === "rejected";
  const sub =
    order.status === "ready"
      ? (order.city ?? "Alam Sutera")
      : `Dikirim ${dateFmt.format(new Date(order.submittedAt))}${order.batchName ? ` · ${order.batchName}` : ""}`;

  const callout = (() => {
    if (closed)
      return (
        <p className="text-muted mt-4 text-[14px] leading-relaxed">
          {order.status === "rejected"
            ? "Pesanan ini tidak bisa diproses."
            : "Pesanan ini dibatalkan. Tidak ada yang perlu dibayar. Kalau sudah transfer, admin akan menghubungimu soal pengembalian dana."}
        </p>
      );
    if (hasChange && order.paymentState === "unpaid" && order.status !== "awaiting_payment")
      return (
        <div className="bg-butter mt-4 rounded-[22px] p-4">
          <p className="text-[15px] font-bold">Ada barang yang harganya berubah</p>
          <p className="mt-1.5 text-[13px] leading-snug">
            Kasih tahu admin lewat WhatsApp kalau kamu setuju, atau pilih barang lain. Bayar baru
            dibuka setelah kamu setuju.
          </p>
          <ButtonLink
            href={ask(`Halo, aku setuju dengan perubahan harga untuk pesanan ${order.number}.`)}
            external
            className="mt-3"
            fullWidth
            icon={<IconWhatsApp size={18} />}
          >
            Setuju lewat WhatsApp
          </ButtonLink>
        </div>
      );
    if (order.status === "submitted")
      return (
        <p className="text-muted mt-4 text-[14px] leading-relaxed">
          Admin sedang cek stok di JPO. Kamu dikabari lewat WhatsApp. Belum ada pembayaran yang
          perlu dilakukan.
        </p>
      );
    if (order.status === "ready")
      return (
        <div className="bg-blush mt-4 rounded-[22px] p-4">
          <p className="text-[15px] font-bold">Barangmu sudah siap</p>
          <p className="mt-1.5 text-[13px] leading-snug">
            Titik dan waktu serah terima disepakati lewat WhatsApp. Bawa nomor order ini.
          </p>
          <ButtonLink
            href={ask(`Halo, pesananku ${order.number} sudah siap. Kapan aku bisa mengambil?`)}
            external
            className="mt-3"
            fullWidth
            icon={<IconWhatsApp size={18} />}
          >
            Atur waktu ambil
          </ButtonLink>
        </div>
      );
    if (order.status === "completed")
      return (
        <p className="text-muted mt-4 text-[14px] leading-relaxed">
          Terima kasih sudah titip. Pesanan ini sudah selesai.
        </p>
      );
    return null;
  })();

  const payOpen = order.status === "awaiting_payment";

  return (
    <div className="mx-auto w-full max-w-[1100px] px-5 py-8 md:px-8 md:py-12">
      <div className="grid gap-10 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-14">
        <div>
          <p className="text-muted text-[11px] font-bold tracking-[0.14em] uppercase">Pesanan</p>
          <h1
            data-testid="order-number"
            className="font-display mt-1 text-[40px] leading-none font-semibold tabular-nums md:text-[54px]"
          >
            {order.number}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <span data-testid="order-status" className={cn(pillBase, STATUS_CHIP[order.status])}>
              {order.status === "awaiting_payment" ? <IconClock size={12} /> : null}
              {order.paymentState === "partial" ? "Dibayar sebagian" : STATUS_LABEL[order.status]}
            </span>
            <span className="text-muted text-[13px]">{sub}</span>
          </div>
          {callout}

          <div className="mt-6">
            <Eyebrow>Barang</Eyebrow>
          </div>
          <Items order={order} />
          <div className="bg-bone mt-4 rounded-[22px] p-[18px]">
            <dl className="space-y-1.5 text-[14px]">
              <div className="flex justify-between gap-4">
                <dt className={order.totalConfirmed !== null ? "text-muted" : "font-bold"}>
                  Estimasi
                </dt>
                <dd className={cn("tabular-nums", order.totalConfirmed === null && "font-bold")}>
                  {formatRupiah(order.subtotal - order.discount)}
                </dd>
              </div>
              {order.discount > 0 ? (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Kode {order.promoCode}</dt>
                  <dd className="text-rasp tabular-nums">−{formatRupiah(order.discount)}</dd>
                </div>
              ) : null}
              {order.totalConfirmed !== null ? (
                <div className="flex items-baseline justify-between gap-4 text-[18px] font-bold">
                  <dt>Terkonfirmasi admin</dt>
                  <dd className="tabular-nums">{formatRupiah(order.totalConfirmed)}</dd>
                </div>
              ) : null}
            </dl>
            <p className="text-muted mt-2 text-[12px] leading-snug">
              {order.totalConfirmed === null
                ? "Estimasi. Total final dikonfirmasi admin setelah stok dicek."
                : `${FULFILLMENT_LABEL[order.fulfillment]}${order.city ? ` · ${order.city}` : ""}`}
            </p>
          </div>

          {!closed ? (
            <>
              <div className="mt-7">
                <Eyebrow>Progres</Eyebrow>
              </div>
              <Timeline index={idx} />
            </>
          ) : null}
        </div>

        <aside className="md:pt-[88px]">
          {payOpen ? <PayBlock order={order} pay={pay} /> : null}
          <div className={cn("grid gap-2.5", payOpen && "mt-6")}>
            <ButtonLink
              href={ask(`Halo, aku mau tanya soal pesanan ${order.number}.`)}
              external
              variant="outline"
              fullWidth
              icon={<IconWhatsApp size={18} />}
            >
              Tanya admin di WhatsApp
            </ButtonLink>
            {order.status === "ready" || order.status === "completed" || order.status === "paid" ? (
              <PrintButton />
            ) : null}
            {buyerCanCancel(order.status, order.paymentState) ? (
              <CancelOrder token={order.token} />
            ) : null}
            {closed || order.status === "completed" ? (
              <ButtonLink href="/katalog" fullWidth>
                Titip lagi
              </ButtonLink>
            ) : null}
          </div>
          {buyerCanCancel(order.status, order.paymentState) ? (
            <p className="text-muted mt-2 text-center text-[12px]">
              Pesanan masih bisa dibatalkan sebelum dibayar.
            </p>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
