"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ItemStateChip, OrderStatusChip, PaymentStateChip } from "@/components/admin/order-chips";
import { Button, ButtonLink } from "@/components/ui/button";
import { SelectField, TextField } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import {
  getProofUrl,
  logWhatsAppMessage,
  moveOrder,
  recordPayment,
  reviewPayment,
  saveAdminNote,
  setItemState,
} from "@/lib/actions/admin-orders";
import { formatRupiah } from "@/lib/format";
import { formatWhen } from "@/lib/orders/format-date";
import {
  FULFILLMENT_LABEL,
  STATUS_LABEL,
  nextStatuses,
  type ItemState,
  type OrderStatus,
} from "@/lib/orders/status";
import {
  WA_TEMPLATES,
  renderTemplate,
  suggestedTemplate,
  waLinkFor,
  type WaTemplateKey,
} from "@/lib/orders/templates";
import type { AdminOrder, OrderItemView } from "@/lib/orders/types";

const card = "border-line rounded-lg border bg-white p-5";
const eyebrow = "text-[11px] font-bold tracking-[0.14em] uppercase";

function useRun() {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  async function run<T extends { ok: boolean; error?: string }>(
    key: string,
    fn: () => Promise<T>,
    done?: string,
  ): Promise<T | null> {
    setBusy(key);
    const res = await fn().catch(() => null);
    setBusy(null);
    if (!res) {
      toast("Belum bisa menghubungi server. Coba lagi.");
      return null;
    }
    if (!res.ok) {
      toast(res.error ?? "Belum tersimpan.");
      return res;
    }
    if (done) toast(done);
    router.refresh();
    return res;
  }
  return { busy, run };
}

function ItemRow({
  item,
  canEdit,
  run,
  busy,
}: {
  item: OrderItemView;
  canEdit: boolean;
  run: ReturnType<typeof useRun>["run"];
  busy: string | null;
}) {
  const [price, setPrice] = useState(String(item.confirmedUnitPrice ?? item.unitPrice));
  const [editing, setEditing] = useState(false);
  const set = (state: ItemState, confirmedUnitPrice: number | null = null) =>
    run(`item-${item.id}`, () => setItemState(item.id, { state, confirmedUnitPrice }), "Tersimpan");
  const dead = item.state === "unavailable" || item.state === "cancelled";
  return (
    <li className="border-line grid gap-3 border-t py-4 first:border-t-0 first:pt-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold tracking-[0.14em] uppercase">{item.brand}</p>
          <p className={dead ? "text-muted line-through" : ""}>
            {item.name}
            {item.color ? ` (${item.color})` : ""}
            {item.size ? ` · size ${item.size}` : ""} · {item.qty}x
          </p>
          <p className="text-muted mt-0.5 text-[13px] tabular-nums">
            Harga Titipan {formatRupiah(item.unitPrice)}
            {item.confirmedUnitPrice !== null
              ? ` · di toko ${formatRupiah(item.confirmedUnitPrice)}`
              : ""}
          </p>
        </div>
        <ItemStateChip state={item.state} />
      </div>
      {canEdit && !dead ? (
        <div className="flex flex-wrap items-end gap-2">
          <Button
            size="sm"
            variant={item.state === "confirmed" ? "primary" : "outline"}
            loading={busy === `item-${item.id}`}
            loadingLabel="Menyimpan…"
            onClick={() => set("confirmed")}
          >
            Ada
          </Button>
          <Button size="sm" variant="outline" onClick={() => setEditing((v) => !v)}>
            Harga berubah
          </Button>
          <Button size="sm" variant="outline" onClick={() => set("unavailable")}>
            Tidak ada
          </Button>
        </div>
      ) : null}
      {editing ? (
        <div className="flex flex-wrap items-end gap-2">
          <TextField
            label="Harga satuan baru"
            inputMode="numeric"
            value={price}
            onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))}
            className="w-48"
          />
          <Button
            size="sm"
            onClick={async () => {
              const r = await set("price_changed", Number(price) || null);
              if (r?.ok) setEditing(false);
            }}
          >
            Simpan harga
          </Button>
        </div>
      ) : null}
    </li>
  );
}

export function OrderDetail({
  order,
  siteUrl,
  canEdit,
  overdue,
}: {
  order: AdminOrder;
  siteUrl: string;
  canEdit: boolean;
  /** Dihitung di server supaya render tetap murni. */
  overdue: boolean;
}) {
  const { busy, run } = useRun();
  const next = nextStatuses(order.status);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [rejectWhy, setRejectWhy] = useState("");
  const [note, setNote] = useState(order.adminNote ?? "");
  const [tpl, setTpl] = useState<WaTemplateKey>(
    suggestedTemplate(order.status, order.paymentState),
  );
  const statusUrl = `${siteUrl}/pesanan/${order.token}`;
  const remaining = Math.max(0, order.due - order.paid);
  const generated = useMemo(
    () =>
      renderTemplate(tpl, {
        name: order.customer.name,
        number: order.number,
        statusUrl,
        total: order.due,
        remaining,
        deadlineText: order.paymentDeadline ? formatWhen(order.paymentDeadline) : null,
        rejectReason: order.payments.findLast((p) => p.state === "rejected")?.rejectReason,
        cancelReason: order.cancelReason,
      }),
    [tpl, order, statusUrl, remaining],
  );
  const [body, setBody] = useState(generated);
  const [lastTpl, setLastTpl] = useState(tpl);
  if (lastTpl !== tpl) {
    setLastTpl(tpl);
    setBody(generated);
  }

  const [payForm, setPayForm] = useState({
    kind: "payment" as "payment" | "refund" | "credit",
    method: "bank_transfer" as "bank_transfer" | "qris" | "cash" | "other",
    amount: "",
    note: "",
  });
  const pending = order.items.some((i) => i.state === "pending");

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <div className="grid content-start gap-6">
        <div>
          <p className={`${eyebrow} text-rasp`}>Pesanan</p>
          <h1
            data-testid="admin-order-number"
            className="font-display mt-1 text-[40px] leading-none font-semibold tabular-nums md:text-[52px]"
          >
            {order.number}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <OrderStatusChip status={order.status} />
            <PaymentStateChip state={order.paymentState} />
            <span className="text-muted text-[13px]">
              {formatWhen(order.submittedAt)}
              {order.batchName ? ` · ${order.batchName}` : ""}
            </span>
          </div>
          {overdue ? (
            <p role="status" className="bg-blush mt-3 rounded-sm px-4 py-3 text-[14px]">
              Batas bayar sudah lewat ({formatWhen(order.paymentDeadline)}). Sistem tidak
              membatalkan otomatis. Kirim pengingat atau batalkan sendiri.
            </p>
          ) : null}
        </div>

        <section className={card} aria-labelledby="items-h">
          <h2 id="items-h" className={`${eyebrow} mb-4`}>
            Barang
          </h2>
          <ul>
            {order.items.map((i) => (
              <ItemRow key={i.id} item={i} canEdit={canEdit} run={run} busy={busy} />
            ))}
          </ul>
          <dl className="border-line mt-4 grid gap-1.5 border-t pt-4 text-[14px]">
            <div className="flex justify-between">
              <dt className="text-muted">Estimasi</dt>
              <dd className="tabular-nums">{formatRupiah(order.subtotal)}</dd>
            </div>
            {order.discount > 0 ? (
              <div className="flex justify-between">
                <dt className="text-muted">Kode {order.promoCode}</dt>
                <dd className="tabular-nums">-{formatRupiah(order.discount)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between text-[16px] font-semibold">
              <dt>
                {order.totalConfirmed === null ? "Total (belum final)" : "Total terkonfirmasi"}
              </dt>
              <dd data-testid="admin-order-total" className="tabular-nums">
                {formatRupiah(order.due)}
              </dd>
            </div>
            {pending ? (
              <p className="text-muted text-[13px]">
                Masih ada barang yang belum dicek. Total final muncul setelah semuanya dicek.
              </p>
            ) : null}
          </dl>
        </section>

        <section className={card} aria-labelledby="pay-h">
          <h2 id="pay-h" className={`${eyebrow} mb-4`}>
            Pembayaran
          </h2>
          <p className="text-[14px]">
            Dibayar <b className="tabular-nums">{formatRupiah(order.paid)}</b> dari{" "}
            <span className="tabular-nums">{formatRupiah(order.due)}</span>. Sisa{" "}
            <b className="tabular-nums">{formatRupiah(remaining)}</b>.
          </p>
          <ul className="mt-4 grid gap-3">
            {order.payments.length === 0 ? (
              <li className="text-muted text-[14px]">Belum ada pembayaran.</li>
            ) : null}
            {order.payments.map((p) => (
              <li key={p.id} className="border-line rounded-sm border p-3 text-[14px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold tabular-nums">
                    {p.kind === "payment" ? "" : p.kind === "refund" ? "Refund " : "Kredit "}
                    {formatRupiah(p.amount)}
                  </span>
                  <span className="text-muted text-[12px]">
                    {p.state === "submitted"
                      ? "Menunggu dicek"
                      : p.state === "verified"
                        ? "Terverifikasi"
                        : "Ditolak"}{" "}
                    · {formatWhen(p.createdAt)}
                  </span>
                </div>
                {p.rejectReason ? (
                  <p className="text-muted mt-1">Alasan: {p.rejectReason}</p>
                ) : null}
                {canEdit && p.state === "submitted" ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {p.hasProof ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          const r = await getProofUrl(p.id).catch(() => null);
                          if (r?.ok) window.open(r.data.url, "_blank", "noopener");
                          else toast(r?.error ?? "Bukti belum bisa dibuka.");
                        }}
                      >
                        Lihat bukti
                      </Button>
                    ) : null}
                    <Button
                      size="sm"
                      loading={busy === `pay-${p.id}`}
                      loadingLabel="Menyimpan…"
                      onClick={() =>
                        run(
                          `pay-${p.id}`,
                          () => reviewPayment(p.id, { decision: "verify" }),
                          "Pembayaran diverifikasi",
                        )
                      }
                    >
                      Verifikasi
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setRejecting(rejecting === p.id ? null : p.id);
                        setRejectWhy("");
                      }}
                    >
                      Tolak
                    </Button>
                  </div>
                ) : null}
                {rejecting === p.id ? (
                  <div className="mt-3 grid gap-3">
                    <TextField
                      label="Alasan ditolak"
                      hint="Pembeli ikut melihat alasan ini."
                      value={rejectWhy}
                      onChange={(e) => setRejectWhy(e.target.value)}
                      maxLength={300}
                    />
                    <div>
                      <Button
                        size="sm"
                        disabled={!rejectWhy.trim()}
                        loading={busy === `pay-${p.id}`}
                        loadingLabel="Menyimpan…"
                        onClick={async () => {
                          const r = await run(
                            `pay-${p.id}`,
                            () => reviewPayment(p.id, { decision: "reject", reason: rejectWhy }),
                            "Bukti ditolak",
                          );
                          if (r?.ok) setRejecting(null);
                        }}
                      >
                        Tolak bukti
                      </Button>
                    </div>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
          {canEdit ? (
            <form
              className="border-line mt-5 grid gap-3 border-t pt-5 sm:grid-cols-2"
              onSubmit={async (e) => {
                e.preventDefault();
                const r = await run(
                  "record",
                  () =>
                    recordPayment(order.id, {
                      ...payForm,
                      amount: Number(payForm.amount),
                      note: payForm.note || undefined,
                    }),
                  "Pembayaran dicatat",
                );
                if (r?.ok) setPayForm((f) => ({ ...f, amount: "", note: "" }));
              }}
            >
              <h3 className={`${eyebrow} sm:col-span-2`}>Catat pembayaran</h3>
              <SelectField
                label="Jenis"
                value={payForm.kind}
                onChange={(e) =>
                  setPayForm({ ...payForm, kind: e.target.value as typeof payForm.kind })
                }
              >
                <option value="payment">Pembayaran masuk</option>
                <option value="refund">Refund</option>
                <option value="credit">Kredit</option>
              </SelectField>
              <SelectField
                label="Cara"
                value={payForm.method}
                onChange={(e) =>
                  setPayForm({ ...payForm, method: e.target.value as typeof payForm.method })
                }
              >
                <option value="bank_transfer">Transfer bank</option>
                <option value="qris">QRIS</option>
                <option value="cash">Tunai</option>
                <option value="other">Lainnya</option>
              </SelectField>
              <TextField
                label="Jumlah (Rp)"
                inputMode="numeric"
                value={payForm.amount}
                onChange={(e) =>
                  setPayForm({ ...payForm, amount: e.target.value.replace(/\D/g, "") })
                }
                hint={remaining > 0 ? `Sisa ${formatRupiah(remaining)}` : undefined}
              />
              <TextField
                label="Catatan"
                value={payForm.note}
                onChange={(e) => setPayForm({ ...payForm, note: e.target.value })}
              />
              <div className="sm:col-span-2">
                <Button type="submit" loading={busy === "record"} loadingLabel="Menyimpan…">
                  Catat
                </Button>
              </div>
            </form>
          ) : null}
        </section>

        <section className={card} aria-labelledby="hist-h">
          <h2 id="hist-h" className={`${eyebrow} mb-4`}>
            Riwayat
          </h2>
          <ol className="grid gap-2 text-[14px]">
            {[...order.events].reverse().map((e) => (
              <li key={e.id} className="flex justify-between gap-4">
                <span>
                  {e.kind === "status" && e.toStatus
                    ? `Status: ${STATUS_LABEL[e.toStatus]}`
                    : e.kind === "message"
                      ? `Pesan WhatsApp dibuka (${e.note ?? ""})`
                      : (e.note ?? e.kind)}
                  <span className="text-muted">
                    {" "}
                    · {e.actor === "admin" ? "admin" : e.actor === "buyer" ? "pembeli" : "sistem"}
                  </span>
                </span>
                <span className="text-muted shrink-0 text-[12px]">{formatWhen(e.createdAt)}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <aside className="grid content-start gap-6">
        <section className={card} aria-labelledby="buyer-h">
          <h2 id="buyer-h" className={`${eyebrow} mb-3`}>
            Pembeli
          </h2>
          <p className="text-[16px] font-semibold">{order.customer.name}</p>
          <p className="text-muted text-[14px] tabular-nums">+{order.customer.whatsapp}</p>
          <p className="mt-3 text-[14px]">
            {FULFILLMENT_LABEL[order.fulfillment]}
            {order.address ? (
              <>
                <br />
                {order.address.recipient}, {order.address.street}, {order.address.city}{" "}
                {order.address.postalCode}
                {order.address.courierNote ? ` (${order.address.courierNote})` : ""}
              </>
            ) : null}
          </p>
          {order.buyerNote ? (
            <p className="bg-bone mt-3 rounded-sm p-3 text-[14px]">
              Catatan pembeli: {order.buyerNote}
            </p>
          ) : null}
          <p className="text-muted mt-3 text-[12px]">
            {order.customer.marketingOptIn
              ? "Boleh dikabari soal restock dan promo."
              : "Tidak untuk pesan promo. Hanya soal pesanannya."}
            {order.source
              ? ` Sumber: ${order.source}${order.campaign ? ` / ${order.campaign}` : ""}.`
              : ""}
          </p>
        </section>

        {canEdit && next.length > 0 ? (
          <section className={card} aria-labelledby="move-h">
            <h2 id="move-h" className={`${eyebrow} mb-3`}>
              Pindah status
            </h2>
            <div className="flex flex-wrap gap-2">
              {next
                .filter((s) => s !== "cancelled" && s !== "rejected")
                .map((s: OrderStatus) => (
                  <Button
                    key={s}
                    size="sm"
                    variant="outline"
                    loading={busy === `move-${s}`}
                    loadingLabel="Menyimpan…"
                    onClick={() =>
                      run(`move-${s}`, () => moveOrder(order.id, { to: s }), "Status diperbarui")
                    }
                  >
                    {STATUS_LABEL[s]}
                  </Button>
                ))}
              {next.includes("cancelled") ? (
                <Button size="sm" variant="outline" onClick={() => setCancelOpen((v) => !v)}>
                  Batalkan
                </Button>
              ) : null}
            </div>
            {cancelOpen ? (
              <div className="border-line mt-4 grid gap-3 rounded-sm border p-3">
                <TextField
                  label="Alasan pembatalan"
                  hint="Pembeli ikut melihat alasan ini. Tidak bisa dibatalkan lagi."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  maxLength={300}
                />
                <div>
                  <Button
                    size="sm"
                    disabled={!reason.trim()}
                    loading={busy === "move-cancelled"}
                    loadingLabel="Menyimpan…"
                    onClick={() =>
                      run(
                        "move-cancelled",
                        () => moveOrder(order.id, { to: "cancelled", reason }),
                        "Pesanan dibatalkan",
                      )
                    }
                  >
                    Batalkan pesanan
                  </Button>
                </div>
              </div>
            ) : null}
            {pending ? (
              <p className="text-muted mt-3 text-[13px]">
                Cek semua barang dulu sebelum meminta pembayaran.
              </p>
            ) : null}
          </section>
        ) : null}

        <section className={card} aria-labelledby="wa-h">
          <h2 id="wa-h" className={`${eyebrow} mb-3`}>
            Kirim pesan WhatsApp
          </h2>
          <SelectField
            label="Templat"
            value={tpl}
            onChange={(e) => setTpl(e.target.value as WaTemplateKey)}
          >
            {WA_TEMPLATES.map((t) => (
              <option key={t.key} value={t.key}>
                {t.label}
              </option>
            ))}
          </SelectField>
          <label
            htmlFor="wa-body"
            className="mt-3 block text-[11px] font-bold tracking-[0.14em] uppercase"
          >
            Isi pesan
          </label>
          <textarea
            id="wa-body"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={6}
            className="border-line-strong focus-visible:border-ink mt-1.5 w-full rounded-sm border bg-white p-3 text-[14px]"
          />
          <div className="mt-3">
            <ButtonLink
              href={waLinkFor(order.customer.whatsapp, body)}
              external
              onClick={() => {
                void logWhatsAppMessage(order.id, { template: tpl, body });
              }}
            >
              Buka WhatsApp
            </ButtonLink>
          </div>
          <p className="text-muted mt-2 text-[12px]">
            Sistem tidak mengirim apa pun sendiri. Kamu yang menekan kirim di WhatsApp.
          </p>
        </section>

        <section className={card} aria-labelledby="note-h">
          <h2 id="note-h" className={`${eyebrow} mb-3`}>
            Catatan admin
          </h2>
          <label htmlFor="admin-note" className="sr-only">
            Catatan admin
          </label>
          <textarea
            id="admin-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={4}
            disabled={!canEdit}
            className="border-line-strong focus-visible:border-ink w-full rounded-sm border bg-white p-3 text-[14px]"
          />
          {canEdit ? (
            <div className="mt-3">
              <Button
                size="sm"
                variant="outline"
                loading={busy === "note"}
                loadingLabel="Menyimpan…"
                onClick={() =>
                  run("note", () => saveAdminNote(order.id, { note }), "Catatan tersimpan")
                }
              >
                Simpan catatan
              </Button>
            </div>
          ) : null}
          <p className="text-muted mt-2 text-[12px]">Hanya terlihat oleh admin.</p>
        </section>
      </aside>
    </div>
  );
}
