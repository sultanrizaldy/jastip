"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import { SelectField, TextField } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { savePromoCode, togglePromoCode } from "@/lib/actions/admin-f3";
import { fromLocalInput, toLocalInput } from "@/lib/admin/marketing-fields";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import {
  PROMO_STATUS_LABEL,
  promoCodeStatus,
  type AdminPromoCode,
  type PromoCodeStatus,
} from "@/lib/orders/admin-types";

type Kind = "price_amount_off" | "price_percent_off" | "fee_waiver";

interface Draft {
  code: string;
  kind: Kind;
  value: string;
  minSubtotal: string;
  maxUses: string;
  perCustomerLimit: string;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
}
const blank: Draft = {
  code: "",
  kind: "price_amount_off",
  value: "",
  minSubtotal: "",
  maxUses: "",
  perCustomerLimit: "",
  startsAt: "",
  endsAt: "",
  isActive: true,
};

const CHIP: Record<PromoCodeStatus, string> = {
  active: "bg-ink text-white",
  scheduled: "bg-lav text-ink",
  ended: "bg-bone text-muted",
  exhausted: "bg-blush text-ink",
  off: "bg-bone text-muted",
};

const digits = (v: string) => v.replace(/\D/g, "");
const num = (v: string): number | null => (v === "" ? null : Number(v));

function describe(c: AdminPromoCode): string {
  const base =
    c.kind === "fee_waiver"
      ? "Gratis fee jasa"
      : c.kind === "price_percent_off"
        ? `Potongan ${c.value}%`
        : `Potongan ${formatRupiah(c.value)}`;
  return c.minSubtotal ? `${base} · min ${formatRupiah(c.minSubtotal)}` : base;
}

/** Daftar dan editor kode promo (O5.3–O5.4). Kode dihitung ulang di server saat pesanan dikirim. */
export function PromoCodesManager({ rows, now }: { rows: AdminPromoCode[]; now: number }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(blank);
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const err = (f: keyof Draft) => (error?.field === f ? error.message : undefined);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));

  function open(row: AdminPromoCode | null) {
    setError(null);
    setDraft(
      row
        ? {
            code: row.code,
            kind: row.kind === "fee_percent_off" ? "fee_waiver" : row.kind,
            value: String(row.value),
            minSubtotal: row.minSubtotal === null ? "" : String(row.minSubtotal),
            maxUses: row.maxUses === null ? "" : String(row.maxUses),
            perCustomerLimit: row.perCustomerLimit === null ? "" : String(row.perCustomerLimit),
            startsAt: toLocalInput(row.startsAt),
            endsAt: toLocalInput(row.endsAt),
            isActive: row.isActive,
          }
        : blank,
    );
    setEditing(row ? row.id : "new");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await savePromoCode(editing === "new" ? null : editing, {
      code: draft.code,
      kind: draft.kind,
      value: draft.kind === "fee_waiver" ? 0 : Number(draft.value || 0),
      minSubtotal: num(draft.minSubtotal),
      maxUses: num(draft.maxUses),
      perCustomerLimit: num(draft.perCustomerLimit),
      startsAt: fromLocalInput(draft.startsAt),
      endsAt: fromLocalInput(draft.endsAt),
      isActive: draft.isActive,
    }).catch(() => null);
    setBusy(false);
    if (!res) return setError({ message: "Belum bisa menghubungi server." });
    if (!res.ok) return setError({ field: res.field, message: res.error });
    toast("Kode tersimpan");
    setEditing(null);
    router.refresh();
  }

  async function toggle(c: AdminPromoCode) {
    const res = await togglePromoCode(c.id, !c.isActive).catch(() => null);
    if (!res) return toast("Belum bisa menghubungi server.");
    if (!res.ok) return toast(res.error);
    toast(c.isActive ? "Kode dinonaktifkan" : "Kode diaktifkan");
    router.refresh();
  }

  return (
    <>
      <div className="mb-5 flex justify-end">
        <Button onClick={() => open(null)}>Kode baru</Button>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="Belum ada"
          accent="kode promo"
          action={<Button onClick={() => open(null)}>Kode baru</Button>}
        >
          Kode promo memberi potongan atau gratis fee saat pembeli mengirim Titipan, dan dihitung
          ulang di server.
        </EmptyState>
      ) : (
        <ul className="grid gap-3">
          {rows.map((c) => {
            const status = promoCodeStatus(c, now);
            return (
              <li
                key={c.id}
                className="border-line grid gap-3 rounded-lg border bg-white p-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] md:items-center md:gap-6 md:p-5"
              >
                <div className="min-w-0">
                  <p className="font-display text-[24px] leading-none font-semibold tracking-wide">
                    {c.code}
                  </p>
                  <p className="text-muted mt-1 text-[13px]">{describe(c)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[14px]">
                  <span
                    className={cn(
                      "rounded-pill inline-flex h-7 items-center px-3 text-[11px] font-bold tracking-[0.1em] uppercase",
                      CHIP[status],
                    )}
                  >
                    {PROMO_STATUS_LABEL[status]}
                  </span>
                  <span className="tabular-nums">
                    {c.usedCount} / {c.maxUses ?? "∞"}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => open(c)}>
                    Ubah
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => toggle(c)}>
                    {c.isActive ? "Nonaktifkan" : "Aktifkan"}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Sheet
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={editing === "new" ? "Kode baru" : "Ubah kode"}
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setEditing(null)}>
              Batal
            </Button>
            <Button type="submit" form="code-form" loading={busy} loadingLabel="Menyimpan…">
              Simpan kode
            </Button>
          </div>
        }
      >
        <form id="code-form" onSubmit={submit} className="grid gap-4">
          {error && !error.field ? (
            <p role="alert" className="text-rasp text-[14px]">
              {error.message}
            </p>
          ) : null}
          <TextField
            label="Kode"
            value={draft.code}
            onChange={(e) => set("code", e.target.value.toUpperCase().replace(/\s/g, ""))}
            error={err("code")}
            hint="Huruf besar, tanpa spasi. Pembeli tidak membedakan huruf besar dan kecil."
            maxLength={24}
          />
          <SelectField
            label="Jenis"
            value={draft.kind}
            onChange={(e) => set("kind", e.target.value as Kind)}
          >
            <option value="price_amount_off">Potongan Rp</option>
            <option value="price_percent_off">Potongan %</option>
            <option value="fee_waiver">Gratis fee</option>
          </SelectField>
          {draft.kind !== "fee_waiver" ? (
            <TextField
              label={draft.kind === "price_percent_off" ? "Nilai (%)" : "Nilai (Rp)"}
              inputMode="numeric"
              value={draft.value}
              onChange={(e) => set("value", digits(e.target.value))}
              error={err("value")}
            />
          ) : null}
          <TextField
            label="Belanja minimum (Rp)"
            inputMode="numeric"
            value={draft.minSubtotal}
            onChange={(e) => set("minSubtotal", digits(e.target.value))}
            error={err("minSubtotal")}
            hint="Kosong berarti tanpa minimum."
          />
          <div className="grid grid-cols-2 gap-3">
            <TextField
              label="Batas pakai total"
              inputMode="numeric"
              value={draft.maxUses}
              onChange={(e) => set("maxUses", digits(e.target.value))}
              error={err("maxUses")}
              hint="Kosong = tanpa batas."
            />
            <TextField
              label="Batas per pelanggan"
              inputMode="numeric"
              value={draft.perCustomerLimit}
              onChange={(e) => set("perCustomerLimit", digits(e.target.value))}
              error={err("perCustomerLimit")}
            />
          </div>
          <TextField
            label="Berlaku mulai"
            type="datetime-local"
            value={draft.startsAt}
            onChange={(e) => set("startsAt", e.target.value)}
            error={err("startsAt")}
          />
          <TextField
            label="Berlaku sampai"
            type="datetime-local"
            value={draft.endsAt}
            onChange={(e) => set("endsAt", e.target.value)}
            error={err("endsAt")}
          />
          <Checkbox
            label="Aktif"
            checked={draft.isActive}
            onChange={(e) => set("isActive", e.target.checked)}
          />
          <p className="text-muted text-[12px]">
            Kode dihitung ulang di server saat pesanan dikirim. Harga dari klien tidak dipercaya.
          </p>
        </form>
      </Sheet>
    </>
  );
}
