"use client";

import { useState } from "react";
import { WhatsAppFallback } from "@/components/states/whatsapp-fallback";
import { Button, ButtonLink } from "@/components/ui/button";
import { IconCheck, IconCopy, IconWhatsApp } from "@/components/ui/icons";
import type { CreatedOrder } from "@/lib/actions/orders";
import { formatRupiah } from "@/lib/format";

const NEXT_STEPS = [
  { t: "Kirim pesan di WhatsApp", s: "Nomor order sudah ada di pesannya" },
  { t: "Admin cek stok di toko", s: "Kamu dikabari lewat WhatsApp" },
  { t: "Konfirmasi, lalu bayar", s: "Bayar setelah stok pasti" },
];

/** Layar "Pesanan terkirim" (O1.3): nomor order, tautan status, dan jaring pengaman bila WhatsApp tidak terbuka. */
export function OrderSent({
  order,
  waNumber,
  count,
  onContinue,
}: {
  order: CreatedOrder;
  waNumber: string;
  count: number;
  onContinue: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [fallback, setFallback] = useState(false);
  const statusPath = `/pesanan/${order.token}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${location.origin}${statusPath}`);
      setCopied(true);
    } catch {
      /* tautan tetap bisa dibuka lewat tombol Lihat status */
    }
  }

  return (
    <div className="px-5 py-7 md:px-7">
      <span className="bg-blush grid size-16 place-items-center rounded-full">
        <IconCheck size={30} />
      </span>
      <h2 className="font-display mt-4 text-[42px] leading-none font-semibold">
        Pesanan <i className="text-rasp">terkirim</i>
      </h2>
      <p className="text-muted mt-2.5 text-[14px] leading-relaxed">
        Titipanmu sudah tersimpan. Tinggal kirim pesan ke admin lewat WhatsApp supaya stoknya dicek.
      </p>

      <div className="border-ink mt-5 rounded-[22px] border-[1.5px] border-dashed bg-white p-4.5">
        <p className="text-muted text-[11px] font-bold tracking-[0.14em] uppercase">Nomor order</p>
        <p
          data-testid="order-number"
          className="font-display mt-1 text-[34px] leading-none font-semibold tabular-nums"
        >
          {order.number}
        </p>
        <dl className="border-line-strong mt-3.5 space-y-1.5 border-t border-dashed pt-3 text-[14px]">
          <div className="flex justify-between gap-4">
            <dt className="text-muted">{count} barang</dt>
            <dd className="font-semibold tabular-nums">{formatRupiah(order.total)}</dd>
          </div>
          {order.discount > 0 ? (
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Kode promo</dt>
              <dd className="text-rasp font-semibold tabular-nums">
                −{formatRupiah(order.discount)}
              </dd>
            </div>
          ) : null}
        </dl>
      </div>

      <div className="bg-bone mt-3.5 flex items-center gap-3 rounded-[18px] p-3.5">
        <div className="min-w-0 flex-1">
          <p className="text-muted text-[11px] font-bold tracking-[0.14em] uppercase">
            Tautan status
          </p>
          <p className="truncate text-[13px] font-semibold">{statusPath}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={copyLink}
          icon={copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
        >
          {copied ? "Tersalin" : "Salin"}
        </Button>
      </div>
      <p className="text-muted mt-2 text-[12px] leading-snug">
        Simpan tautan ini. Dengan tautan ini kamu bisa lihat status dan upload bukti bayar tanpa
        login.
      </p>

      <h3 className="mt-6 text-[11px] font-bold tracking-[0.14em] uppercase">Selanjutnya</h3>
      <ol className="mt-3 space-y-3">
        {NEXT_STEPS.map((s, i) => (
          <li key={s.t} className="flex gap-3.5">
            <span
              aria-hidden="true"
              className={
                i === 0
                  ? "bg-rasp ring-blush grid size-[26px] shrink-0 place-items-center rounded-full ring-[5px]"
                  : "border-line-strong size-[26px] shrink-0 rounded-full border-[1.5px]"
              }
            >
              {i === 0 ? <span className="size-2 rounded-full bg-white" /> : null}
            </span>
            <span>
              <span className="block text-[14px] font-semibold">{s.t}</span>
              <span className="text-muted block text-[12px]">{s.s}</span>
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-7 grid gap-2.5">
        <a
          href={order.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => setTimeout(() => setFallback(true), 1500)}
          className="rounded-pill bg-ink hover:bg-ink-soft flex h-14 w-full items-center justify-center gap-2 text-[13px] font-bold tracking-[0.1em] text-white uppercase"
        >
          <IconWhatsApp size={18} /> Buka WhatsApp
        </a>
        <ButtonLink href={statusPath} variant="outline" fullWidth>
          Lihat status pesanan
        </ButtonLink>
        <button
          type="button"
          onClick={onContinue}
          className="min-h-11 text-[14px] font-semibold underline underline-offset-4"
        >
          Lanjut belanja
        </button>
      </div>
      {order.shortened ? (
        <p className="text-muted mt-3 text-[12px]">
          Pesan terlalu panjang untuk tautan, jadi versi singkat yang dikirim. Pesan lengkap bisa
          disalin.
        </p>
      ) : null}
      {fallback ? (
        <div className="mt-6">
          <WhatsAppFallback message={order.message} number={waNumber} />
        </div>
      ) : null}
    </div>
  );
}
