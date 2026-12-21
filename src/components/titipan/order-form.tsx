"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import { TextField } from "@/components/ui/field";
import { IconArrowLeft, IconBag, IconWhatsApp } from "@/components/ui/icons";
import {
  createOrder,
  previewOrder,
  type CreatedOrder,
  type OrderPreview,
} from "@/lib/actions/orders";
import { currentUtm } from "@/lib/analytics/client";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import { FULFILLMENT_LABEL, type Fulfillment } from "@/lib/orders/status";
import { createOrderSchema } from "@/lib/schemas/order";

export interface OrderFormItem {
  productId: string;
  size: string | null;
  qty: number;
}

const FULFILL_HELP: Record<Fulfillment, string> = {
  pickup: "Serah terima di area Alam Sutera. Waktu dan titik disepakati lewat WhatsApp.",
  courier: "Alamat diisi di bawah. Ongkir disepakati di WhatsApp.",
  instant: "Gojek atau Grab dipesan admin. Ongkir ditanggung kamu.",
};

type Errors = Record<string, string>;

/**
 * Langkah 2 Titipan: data pembeli lalu "Kirim Titipan" (ORDERS 2, desain O1).
 * Tidak ada pembayaran di sini. Server menghitung ulang harga dan kode promo; angka di layar hanya tampilan.
 */
export function OrderForm({
  items,
  note: initialNote,
  count,
  estimate,
  batchNote,
  onBack,
  onDone,
}: {
  items: OrderFormItem[];
  note: string;
  count: number;
  estimate: number | null;
  batchNote?: ReactNode;
  onBack: () => void;
  onDone: (order: CreatedOrder) => void;
}) {
  const [key] = useState(() => crypto.randomUUID());
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [fulfillment, setFulfillment] = useState<Fulfillment>("pickup");
  const [address, setAddress] = useState({
    recipient: "",
    street: "",
    city: "",
    postalCode: "",
    courierNote: "",
  });
  const [note, setNote] = useState(initialNote);
  const [promoInput, setPromoInput] = useState("");
  const [promo, setPromo] = useState<OrderPreview | null>(null);
  const [promoBusy, setPromoBusy] = useState(false);
  const [consent, setConsent] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const honey = useId();

  async function applyPromo() {
    if (!promoInput.trim()) return;
    setPromoBusy(true);
    setErrors((e) => ({ ...e, promoCode: "" }));
    const res = await previewOrder({ items, promoCode: promoInput }).catch(() => null);
    setPromoBusy(false);
    if (!res)
      return setErrors((e) => ({ ...e, promoCode: "Kode belum bisa dicek. Coba lagi sebentar." }));
    if (!res.ok) {
      setPromo(null);
      return setErrors((e) => ({ ...e, promoCode: res.error }));
    }
    setPromo(res.data);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const utm = currentUtm();
    const payload = {
      name,
      whatsapp,
      fulfillment,
      address:
        fulfillment === "pickup"
          ? undefined
          : { ...address, courierNote: address.courierNote || undefined },
      note: note || undefined,
      promoCode: promo?.promoCode ?? undefined,
      consentPrivacy: consent,
      marketingOptIn: marketing,
      items,
      source: utm.source,
      medium: utm.medium,
      campaign: utm.campaign,
      idempotencyKey: key,
      website:
        document.getElementById(honey) instanceof HTMLInputElement
          ? (document.getElementById(honey) as HTMLInputElement).value
          : "",
    };
    const local = createOrderSchema.safeParse(payload);
    if (!local.success) {
      const next: Errors = {};
      for (const issue of local.error.issues) {
        const k = issue.path.length > 1 ? String(issue.path[1]) : String(issue.path[0]);
        next[k === "consentPrivacy" ? "consent" : k] ??= issue.message;
      }
      setErrors(next);
      const first = document.querySelector<HTMLElement>("[data-order-form] [aria-invalid=true]");
      first?.focus();
      return;
    }
    setErrors({});
    setBusy(true);
    const res = await createOrder(local.data).catch(() => null);
    setBusy(false);
    if (!res)
      return setFormError("Belum tersimpan. Isianmu masih ada. Periksa koneksi lalu coba lagi.");
    if (!res.ok) {
      if (res.field === "promoCode") {
        setPromo(null);
        return setErrors({ promoCode: res.error });
      }
      return setFormError(res.error);
    }
    onDone(res.data);
  }

  const total = promo ? promo.total : estimate;

  return (
    <form data-order-form onSubmit={submit} noValidate className="px-5 py-5 md:px-7">
      <button
        type="button"
        onClick={onBack}
        className="text-muted -ml-2 inline-flex min-h-11 items-center gap-2 px-2 text-[13px] font-semibold"
      >
        <IconArrowLeft size={16} /> Kembali ke Titipan
      </button>
      <p className="text-rasp mt-1 text-[11px] font-bold tracking-[0.14em] uppercase">
        Langkah 2 dari 2
      </p>
      <h2 className="font-display mt-1 text-[34px] leading-none font-semibold">
        Data <i className="text-rasp">pembeli</i>
      </h2>
      <p className="text-muted mt-2 text-[13px]">
        Dipakai admin untuk mengabari stok. Tidak dibagikan ke pihak lain.
      </p>

      <div className="bg-bone mt-5 flex items-center gap-3 rounded-[20px] p-3.5">
        <span className="bg-blush grid size-11 place-items-center rounded-[12px]">
          <IconBag size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-bold">{count} barang di Titipan</p>
          <p className="text-muted text-[12px]">
            {total !== null ? `Estimasi ${formatRupiah(total)}` : "Menghitung estimasi…"}
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="min-h-11 text-[13px] font-bold underline underline-offset-4"
        >
          Ubah
        </button>
      </div>

      {batchNote ? <div className="mt-4">{batchNote}</div> : null}

      <div className="mt-6 grid gap-4">
        <TextField
          label="Nama"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
          error={errors.name}
          maxLength={80}
        />
        <TextField
          label="Nomor WhatsApp"
          value={whatsapp}
          onChange={(e) => setWhatsapp(e.target.value)}
          inputMode="tel"
          autoComplete="tel"
          placeholder="0812 3456 7890"
          hint="Dipakai admin untuk mengabari stok."
          error={errors.whatsapp}
        />
      </div>

      <fieldset className="mt-6">
        <legend className="text-[11px] font-bold tracking-[0.14em] uppercase">Pengambilan</legend>
        <div className="mt-2 grid gap-2.5">
          {(Object.keys(FULFILLMENT_LABEL) as Fulfillment[]).map((f) => (
            <label
              key={f}
              className={cn(
                "flex min-h-[68px] cursor-pointer items-center gap-3.5 rounded-[20px] border bg-white px-4 py-3 transition-colors",
                fulfillment === f ? "border-ink border-2" : "border-line-strong",
                "has-[:focus-visible]:outline-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2",
              )}
            >
              <input
                type="radio"
                name="fulfillment"
                value={f}
                checked={fulfillment === f}
                onChange={() => setFulfillment(f)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={cn(
                  "grid size-[22px] shrink-0 place-items-center rounded-full border-[1.5px]",
                  fulfillment === f ? "border-ink" : "border-line-strong",
                )}
              >
                {fulfillment === f ? <span className="bg-rasp size-3 rounded-full" /> : null}
              </span>
              <span>
                <span className="block text-[15px] font-bold">{FULFILLMENT_LABEL[f]}</span>
                <span className="text-muted block text-[12px] leading-snug">{FULFILL_HELP[f]}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {fulfillment !== "pickup" ? (
        <div className="bg-bone mt-4 grid gap-4 rounded-[22px] p-4.5">
          <p className="text-[11px] font-bold tracking-[0.14em] uppercase">Alamat pengiriman</p>
          <TextField
            label="Nama penerima"
            value={address.recipient}
            onChange={(e) => setAddress({ ...address, recipient: e.target.value })}
            autoComplete="name"
            error={errors.recipient}
          />
          <TextField
            label="Alamat"
            value={address.street}
            onChange={(e) => setAddress({ ...address, street: e.target.value })}
            autoComplete="street-address"
            error={errors.street}
          />
          <div className="grid grid-cols-[minmax(0,1fr)_120px] gap-3">
            <TextField
              label="Kota"
              value={address.city}
              onChange={(e) => setAddress({ ...address, city: e.target.value })}
              autoComplete="address-level2"
              error={errors.city}
            />
            <TextField
              label="Kode pos"
              value={address.postalCode}
              onChange={(e) => setAddress({ ...address, postalCode: e.target.value })}
              inputMode="numeric"
              autoComplete="postal-code"
              error={errors.postalCode}
            />
          </div>
          <TextField
            label="Catatan kurir (opsional)"
            value={address.courierNote}
            onChange={(e) => setAddress({ ...address, courierNote: e.target.value })}
            maxLength={120}
          />
          {errors.address ? (
            <p className="text-rasp text-[12px] font-semibold">{errors.address}</p>
          ) : null}
        </div>
      ) : null}

      <label className="mt-6 block">
        <span className="text-[11px] font-bold tracking-[0.14em] uppercase">
          Catatan (opsional)
        </span>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={300}
          rows={3}
          placeholder="Warna lain boleh, ukuran cadangan, dll."
          className="border-line-strong focus-visible:border-ink mt-2 w-full rounded-sm border bg-white p-3.5 text-[15px]"
        />
        <span className="text-muted text-[12px]">{note.length}/300</span>
      </label>

      <div className="mt-4">
        <div className="flex items-end gap-2.5">
          <TextField
            label="Kode promo"
            value={promoInput}
            onChange={(e) => {
              setPromoInput(e.target.value.toUpperCase());
              if (promo) setPromo(null);
            }}
            autoCapitalize="characters"
            className="flex-1"
            error={errors.promoCode || undefined}
          />
          <Button
            variant="outline"
            onClick={applyPromo}
            loading={promoBusy}
            loadingLabel="Cek…"
            disabled={!promoInput.trim()}
          >
            Pakai
          </Button>
        </div>
        {promo ? (
          <p role="status" className="text-rasp mt-2 text-[13px] font-semibold">
            {promo.promoCode} dipakai: potongan {formatRupiah(promo.discount)}
          </p>
        ) : null}
      </div>

      {/* Honeypot: tersembunyi dari manusia dan pembaca layar. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor={honey}>Website</label>
        <input id={honey} tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      <div className="mt-6">
        <Checkbox
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          aria-invalid={errors.consent ? true : undefined}
          label={
            <span>
              Aku setuju data ini dipakai untuk memproses pesanan, sesuai{" "}
              <a href="/privasi" target="_blank" className="underline underline-offset-3">
                Kebijakan privasi
              </a>
              .
            </span>
          }
        />
        {errors.consent ? (
          <p className="text-rasp ml-[34px] text-[12px] font-semibold">{errors.consent}</p>
        ) : null}
        <Checkbox
          checked={marketing}
          onChange={(e) => setMarketing(e.target.checked)}
          label={
            <span>
              Kabari aku soal restock dan promo lewat WhatsApp.
              <span className="text-muted block text-[12px]">
                Boleh dilewati. Bisa berhenti kapan saja.
              </span>
            </span>
          }
        />
      </div>

      {formError ? (
        <div role="alert" className="border-rasp mt-5 rounded-[22px] border-[1.5px] bg-white p-4">
          <p className="text-rasp text-[15px] font-bold">Belum tersimpan</p>
          <p className="text-muted mt-1 text-[13px] leading-snug">{formError}</p>
        </div>
      ) : null}

      <div className="mt-6">
        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={busy}
          loadingLabel="Mengirim…"
          icon={<IconWhatsApp size={18} />}
        >
          Kirim Titipan
        </Button>
        <p className="text-muted mt-3 text-center text-[12px] leading-snug">
          Belum ada pembayaran di website. Pesananmu tersimpan dulu, lalu admin cek stok.
        </p>
      </div>
    </form>
  );
}
