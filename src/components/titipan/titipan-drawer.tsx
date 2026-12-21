"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ProductImage } from "@/components/catalog/product-image";
import { Button, ButtonLink } from "@/components/ui/button";
import { Stepper } from "@/components/ui/controls";
import { IconClose, IconClock } from "@/components/ui/icons";
import { Sheet } from "@/components/ui/sheet";
import type { CreatedOrder } from "@/lib/actions/orders";
import { priceTitipan, type PriceTitipanResult } from "@/lib/actions/titipan";
import { formatRupiah } from "@/lib/format";
import type { OpenBatch } from "@/lib/queries/batches";
import { useHydrated } from "@/lib/use-hydrated";
import { selectCount, useTitipan } from "@/stores/titipan";
import { useUi } from "@/stores/ui";
import { OrderForm } from "./order-form";
import { OrderSent } from "./order-sent";

type Step = "cart" | "form" | "sent";

const closesFmt = new Intl.DateTimeFormat("id-ID", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

/**
 * Drawer Titipan (DESIGN 5.4, desain O1). Tiga langkah: daftar Titipan, data pembeli, pesanan terkirim.
 * Tidak ada pembayaran di sini. Harga dihitung ulang server (`priceTitipan`, `createOrder`); angka lokal hanya petunjuk.
 */
export function TitipanDrawer({ waNumber, batch }: { waNumber: string; batch: OpenBatch | null }) {
  const open = useUi((s) => s.titipanOpen);
  const setOpen = useUi((s) => s.setTitipanOpen);
  const hydrated = useHydrated();
  const { lines, setQty, remove, clear } = useTitipan();
  const count = useTitipan(selectCount);
  const [priced, setPriced] = useState<PriceTitipanResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState("");
  const [step, setStep] = useState<Step>("cart");
  const [sent, setSent] = useState<{ order: CreatedOrder; count: number } | null>(null);
  const seq = useRef(0);

  const items = useMemo(
    () => lines.map((l) => ({ productId: l.productId, size: l.size, qty: l.qty })),
    [lines],
  );
  const payload = useMemo(() => ({ items, note: note || undefined }), [items, note]);

  useEffect(() => {
    if (!open || lines.length === 0 || step !== "cart") return;
    const mine = ++seq.current;
    const t = setTimeout(async () => {
      setLoading(true);
      const res = await priceTitipan(payload).catch((): PriceTitipanResult => ({
        ok: false,
        error: "Harga belum bisa dicek. Coba lagi sebentar.",
      }));
      if (mine === seq.current) {
        setPriced(res);
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [open, payload, lines.length, step]);

  const priceOf = (productId: string, size: string | null) =>
    priced?.ok ? priced.lines.find((l) => l.productId === productId && l.size === size) : undefined;

  const empty = step === "cart" && (!hydrated || lines.length === 0);
  const batchNote = batch ? (
    <div className="bg-lav flex items-center gap-3 rounded-[20px] px-4 py-3 text-[13px] leading-snug">
      <IconClock size={20} />
      <p>
        <b>{batch.name}</b> tutup {closesFmt.format(new Date(batch.closesAt))}. Pesanan masuk
        sebelum itu ikut belanja ke JPO.
      </p>
    </div>
  ) : null;

  function close(v: boolean) {
    setOpen(v);
    if (!v) {
      // Setelah pesanan terkirim, buka lagi selalu mulai dari daftar yang kosong.
      if (step === "sent") {
        setSent(null);
        setPriced(null);
      }
      setStep("cart");
    }
  }

  return (
    <Sheet
      open={open}
      onOpenChange={close}
      title={
        step === "form"
          ? "Titipan"
          : `Titipan${hydrated && count > 0 && step === "cart" ? ` (${count})` : ""}`
      }
      side="right"
      className="md:max-w-[560px]"
      footer={
        empty || step !== "cart" ? undefined : (
          <div className="space-y-3">
            <Button
              fullWidth
              size="lg"
              disabled={!priced?.ok}
              loading={loading && !priced?.ok}
              loadingLabel="Mengecek harga…"
              onClick={() => setStep("form")}
            >
              Lanjut: data pembeli
            </Button>
            <Button variant="outline" fullWidth onClick={() => close(false)}>
              Keep browsing
            </Button>
          </div>
        )
      }
    >
      {step === "sent" && sent ? (
        <OrderSent
          order={sent.order}
          waNumber={waNumber}
          count={sent.count}
          onContinue={() => close(false)}
        />
      ) : step === "form" ? (
        <OrderForm
          items={items}
          note={note}
          count={count}
          estimate={priced?.ok ? priced.total : null}
          batchNote={batchNote}
          onBack={() => setStep("cart")}
          onDone={(order) => {
            setSent({ order, count });
            clear();
            setNote("");
            setStep("sent");
          }}
        />
      ) : (
        <div className="px-5 py-5 md:px-7">
          {empty ? (
            <div className="py-10 text-center">
              <p className="font-display text-[34px] leading-tight font-semibold">
                Titipanmu <i className="text-rasp">masih kosong</i>
              </p>
              <p className="text-ink-soft mt-3 text-[14px]">
                Tambahkan barang dulu, nanti kami cek stoknya di toko.
              </p>
              <ButtonLink href="/katalog" className="mt-6" onClick={() => close(false)}>
                Mulai belanja
              </ButtonLink>
            </div>
          ) : (
            <>
              <p className="text-muted text-[13px]">Belum ada pembayaran di website.</p>
              <ul className="divide-line mt-4 divide-y">
                {lines.map((l) => {
                  const p = priceOf(l.productId, l.size);
                  const unit = p?.unitPrice ?? l.hintPrice;
                  const gone = p && !p.available;
                  return (
                    <li key={l.key} className="flex gap-4 py-5">
                      <Link
                        href={`/produk/${l.slug}`}
                        aria-label={`${l.brand} ${l.name}`}
                        onClick={() => close(false)}
                        className="bg-bone relative block aspect-[4/5] w-[76px] shrink-0 overflow-hidden rounded-sm"
                      >
                        {l.coverPath ? (
                          <ProductImage path={l.coverPath} alt="" sizes="76px" />
                        ) : null}
                      </Link>
                      <div className="min-w-0 flex-1">
                        <p className="text-muted text-[11px] font-bold tracking-[0.14em] uppercase">
                          {l.brand}
                        </p>
                        <p className="font-display text-[22px] leading-tight font-semibold">
                          {l.name}
                        </p>
                        <p className="text-muted text-[13px]">
                          {[l.color, l.size ? `size ${l.size}` : "ukuran: tanya admin"]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                        {gone ? (
                          <p className="text-rasp mt-1 text-[13px] font-semibold">
                            Sudah tidak tersedia
                          </p>
                        ) : (
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                            <Stepper
                              value={l.qty}
                              min={1}
                              max={10}
                              onChange={(q) => setQty(l.key, q)}
                              label={`Jumlah ${l.name}`}
                            />
                            <div className="text-right">
                              <p className="font-medium tabular-nums">
                                {formatRupiah(unit * l.qty)}
                              </p>
                              {p?.ecommerce && p.ecommerce > unit ? (
                                <p className="text-muted text-[12px] tabular-nums line-through">
                                  {formatRupiah(p.ecommerce * l.qty)}
                                </p>
                              ) : null}
                            </div>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => remove(l.key)}
                          className="text-muted mt-1 inline-flex min-h-11 items-center gap-1 text-[13px] underline underline-offset-4"
                          aria-label={`Hapus ${l.name} dari Titipan`}
                        >
                          <IconClose size={12} /> Hapus
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <label className="mt-2 block">
                <span className="text-[13px] font-semibold">Catatan untuk admin (opsional)</span>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={300}
                  rows={2}
                  placeholder="Warna lain boleh, ukuran cadangan, dll."
                  className="border-line-strong focus-visible:border-ink mt-2 w-full rounded-md border bg-white p-3 text-[14px]"
                />
              </label>

              {priced && !priced.ok ? (
                <p role="alert" className="text-rasp mt-4 text-[14px] font-semibold">
                  {priced.error}
                </p>
              ) : null}
              {priced?.ok && priced.removed > 0 ? (
                <p role="status" className="bg-butter mt-4 rounded-md p-3 text-[13px]">
                  {priced.removed} barang sudah tidak tersedia dan tidak ikut dikirim. Hapus dari
                  daftar jika perlu.
                </p>
              ) : null}

              <section aria-label="Ringkasan" className="bg-bone mt-6 rounded-lg p-5">
                <div className="flex items-end justify-between">
                  <p className="text-[14px] font-bold">Estimated total ({count} items)</p>
                  <p className="font-display text-[34px] leading-none font-semibold tabular-nums">
                    {priced?.ok ? formatRupiah(priced.total) : "…"}
                  </p>
                </div>
                {priced?.ok && priced.saved > 0 ? (
                  <p className="text-rasp mt-2 text-[13px] font-semibold">
                    You save {formatRupiah(priced.saved)} vs online
                  </p>
                ) : null}
                <p className="text-muted mt-2 text-[12px]">
                  Estimasi. Total final dikonfirmasi admin setelah stok pasti.
                </p>
              </section>
            </>
          )}
        </div>
      )}
    </Sheet>
  );
}
