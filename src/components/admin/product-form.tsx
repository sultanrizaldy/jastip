"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { PhotoManager } from "@/components/admin/photo-manager";
import { StatusBadge } from "@/components/admin/status-badge";
import { PriceBreakdown } from "@/components/catalog/price";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { SelectField, TextArea, TextField } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { saveProduct } from "@/lib/actions/products";
import { slugify, priceWarnings } from "@/lib/admin/slug";
import type { AdminProductDetail } from "@/lib/admin/products";
import { formatRupiah } from "@/lib/format";
import { suggestSellingPrice } from "@/lib/pricing";
import { PRODUCT_STATUSES } from "@/lib/schemas/product";

type Option = { id: string; name: string };
type Variant = { sizeLabel: string; state: "in_stock" | "limited" | "out" };

const SIZE_PRESETS = {
  Sepatu: ["36", "37", "38", "39", "40", "41", "42", "43", "44", "45", "46"],
  Baju: ["S", "M", "L", "XL"],
  Lain: ["One size"],
};
const STATE_LABEL = { in_stock: "Ada", limited: "Terbatas", out: "Habis" } as const;
const NEXT_STATE = { in_stock: "limited", limited: "out", out: "in_stock" } as const;

const digits = (v: string) => (v.replace(/\D/g, "") === "" ? null : Number(v.replace(/\D/g, "")));
const num = (n: number | null) => (n === null ? "" : String(n));

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="border-line rounded-lg border p-5 md:p-7" aria-labelledby={`sec-${n}`}>
      <h2
        id={`sec-${n}`}
        className="font-display flex items-baseline gap-3 text-[26px] font-semibold"
      >
        <span className="text-rasp text-[36px] italic">{n}</span>
        {title}
      </h2>
      <div className="mt-5 space-y-4">{children}</div>
    </section>
  );
}

/** Form editor produk (ADMIN 6.3). Satu kolom di mobile; pratinjau harga di kanan pada desktop. */
export function ProductForm({
  product,
  brands,
  categories,
}: {
  product: AdminProductDetail | null;
  brands: Option[];
  categories: Option[];
}) {
  const router = useRouter();
  const [saving, setSaving] = useState<"draft" | "publish" | null>(null);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [updatedAt, setUpdatedAt] = useState(product?.updatedAt);
  const [id, setId] = useState(product?.id ?? null);
  const [photoCount, setPhotoCount] = useState(product?.images.length ?? 0);

  const [brandId, setBrandId] = useState(product?.brandId ?? brands[0]?.id ?? "");
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? categories[0]?.id ?? "");
  const [name, setName] = useState(product?.name ?? "");
  const [color, setColor] = useState(product?.color ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [storePrice, setStorePrice] = useState<number | null>(product?.storePrice ?? null);
  const [storeSale, setStoreSale] = useState<number | null>(product?.storeSalePrice ?? null);
  const [fee, setFee] = useState<number | null>(product?.fee ?? 100_000);
  // null = belum diubah admin; harga jual mengikuti saran.
  const [sellingOverride, setSellingOverride] = useState<number | null>(
    product?.sellingPrice ?? null,
  );
  const [sellingTouched, setSellingTouched] = useState(Boolean(product));
  const [ecommerce, setEcommerce] = useState<number | null>(product?.ecommercePrice ?? null);
  const [ecommerceUrl, setEcommerceUrl] = useState(product?.ecommerceUrl ?? "");
  const [status, setStatus] = useState(product?.status ?? "draft");
  const [featured, setFeatured] = useState(product?.isFeatured ?? false);
  const [adminNote, setAdminNote] = useState(product?.adminNote ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [variants, setVariants] = useState<Variant[]>(product?.variants ?? []);

  const brandName = brands.find((b) => b.id === brandId)?.name ?? "";
  const autoSlug = useMemo(() => slugify(brandName, name, color), [brandName, name, color]);
  const suggested =
    storePrice === null ? null : suggestSellingPrice(storePrice, storeSale, fee ?? 0);
  const selling = sellingTouched ? sellingOverride : suggested;

  const warnings = priceWarnings({
    storePrice: storePrice ?? 0,
    fee: fee ?? 0,
    sellingPrice: selling ?? 0,
    ecommercePrice: ecommerce,
  });

  const preview =
    selling !== null && storePrice !== null
      ? {
          selling,
          effective: selling,
          store: storePrice,
          storeSale,
          fee: fee ?? 0,
          discountPct:
            storeSale !== null && storePrice > 0 && storeSale < storePrice
              ? Math.round((1 - storeSale / storePrice) * 100)
              : null,
          ecommerce: ecommerce && ecommerce > selling ? ecommerce : null,
          savePct:
            ecommerce && ecommerce > selling ? Math.round((1 - selling / ecommerce) * 100) : null,
        }
      : null;

  const toggleSize = (label: string) =>
    setVariants((cur) =>
      cur.some((v) => v.sizeLabel === label)
        ? cur.filter((v) => v.sizeLabel !== label)
        : [...cur, { sizeLabel: label, state: "in_stock" }],
    );

  async function submit(target: "draft" | "publish") {
    setError(null);
    setSaving(target);
    const res = await saveProduct(
      id,
      {
        slug: slug || autoSlug,
        brandId,
        categoryId,
        name,
        color: color || null,
        description: description || null,
        storePrice: storePrice ?? NaN,
        storeSalePrice: storeSale,
        fee: fee ?? 0,
        sellingPrice: selling ?? NaN,
        ecommercePrice: ecommerce,
        ecommerceUrl: ecommerceUrl || null,
        status: target === "publish" ? "available" : status === "available" ? "draft" : status,
        publishedAt: product?.publishedAt ?? null,
        isFeatured: featured,
        sourceUrl: product?.sourceUrl ?? null,
        adminNote: adminNote || null,
        expectedUpdatedAt: updatedAt,
      },
      variants,
    ).catch(() => null);
    setSaving(null);
    if (!res)
      return setError({ message: "Belum bisa menghubungi server. Isianmu masih aman, coba lagi." });
    if (!res.ok) return setError({ message: res.error, field: res.field });
    setUpdatedAt(res.data.updatedAt);
    toast(target === "publish" ? "Produk tayang" : "Draf tersimpan");
    if (!id) {
      setId(res.data.id);
      router.replace(`/admin/produk/${res.data.id}`);
    } else {
      router.refresh();
    }
  }

  const errFor = (f: string) => (error?.field === f ? error.message : undefined);

  return (
    <form
      className="grid gap-6 pb-28 lg:grid-cols-[1fr_380px]"
      onSubmit={(e) => {
        e.preventDefault();
        void submit("draft");
      }}
      noValidate
    >
      <div className="space-y-6">
        <Section n={1} title="Foto">
          <PhotoManager productId={id} initial={product?.images ?? []} onChange={setPhotoCount} />
        </Section>

        <Section n={2} title="Info dasar">
          <SelectField label="Merek" value={brandId} onChange={(e) => setBrandId(e.target.value)}>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Nama produk"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={120}
            error={errFor("name")}
            required
          />
          <TextField
            label="Warna"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            maxLength={60}
          />
          <SelectField
            label="Kategori"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </SelectField>
          <TextArea
            label="Deskripsi (opsional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={2000}
            rows={3}
          />
          <TextField
            label="Slug"
            hint={
              id
                ? "Mengubah slug produk yang sudah tayang membuat pengalihan dari slug lama."
                : "Dibuat otomatis dari merek, nama, dan warna."
            }
            value={slug || autoSlug}
            onChange={(e) => setSlug(e.target.value)}
            error={errFor("slug")}
          />
        </Section>

        <Section n={3} title="Harga">
          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              label="Harga toko (label)"
              inputMode="numeric"
              value={num(storePrice)}
              onChange={(e) => setStorePrice(digits(e.target.value))}
              required
              error={errFor("storePrice")}
            />
            <TextField
              label="Harga setelah diskon toko"
              inputMode="numeric"
              value={num(storeSale)}
              onChange={(e) => setStoreSale(digits(e.target.value))}
              error={errFor("storeSalePrice")}
            />
            <TextField
              label="Fee jastip"
              inputMode="numeric"
              value={num(fee)}
              onChange={(e) => setFee(digits(e.target.value))}
            />
            <TextField
              label="Harga jual"
              inputMode="numeric"
              value={num(selling)}
              onChange={(e) => {
                setSellingTouched(true);
                setSellingOverride(digits(e.target.value));
              }}
              hint={suggested !== null ? `Saran: ${formatRupiah(suggested)}` : undefined}
              required
              error={errFor("sellingPrice")}
            />
            <TextField
              label="Harga e-commerce (opsional)"
              inputMode="numeric"
              value={num(ecommerce)}
              onChange={(e) => setEcommerce(digits(e.target.value))}
            />
            <TextField
              label="Tautan harga e-commerce"
              type="url"
              value={ecommerceUrl}
              onChange={(e) => setEcommerceUrl(e.target.value)}
              error={errFor("ecommerceUrl")}
            />
          </div>
          {warnings.map((w) => (
            <p key={w} role="status" className="bg-butter rounded-md p-3 text-[13px]">
              {w}
            </p>
          ))}
        </Section>

        <Section n={4} title="Ukuran">
          {Object.entries(SIZE_PRESETS).map(([group, labels]) => (
            <fieldset key={group}>
              <legend className="text-muted mb-2 text-[12px] font-bold tracking-[0.1em] uppercase">
                {group}
              </legend>
              <div className="flex flex-wrap gap-2">
                {labels.map((l) => (
                  <Chip
                    key={l}
                    selected={variants.some((v) => v.sizeLabel === l)}
                    onClick={() => toggleSize(l)}
                  >
                    {l}
                  </Chip>
                ))}
              </div>
            </fieldset>
          ))}
          {variants.length > 0 ? (
            <ul className="flex flex-wrap gap-2" aria-label="Status ukuran">
              {variants.map((v) => (
                <li key={v.sizeLabel}>
                  <button
                    type="button"
                    onClick={() =>
                      setVariants((cur) =>
                        cur.map((x) =>
                          x.sizeLabel === v.sizeLabel ? { ...x, state: NEXT_STATE[x.state] } : x,
                        ),
                      )
                    }
                    className="rounded-pill border-line-strong inline-flex min-h-11 items-center gap-2 border px-4 text-[13px]"
                    aria-label={`Ukuran ${v.sizeLabel}: ${STATE_LABEL[v.state]}. Ketuk untuk mengubah.`}
                  >
                    <b>{v.sizeLabel}</b> {STATE_LABEL[v.state]}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </Section>

        <Section n={5} title="Status dan catatan">
          <SelectField
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value as typeof status)}
            error={errFor("status")}
          >
            {PRODUCT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </SelectField>
          <label className="flex min-h-11 items-center gap-3 text-[14px]">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="accent-ink size-5"
            />
            Tampilkan sebagai unggulan
          </label>
          <TextArea
            label="Catatan admin (tidak pernah tampil di publik)"
            value={adminNote}
            onChange={(e) => setAdminNote(e.target.value)}
            maxLength={2000}
            rows={2}
          />
        </Section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start" aria-label="Pratinjau">
        {product ? <StatusBadge status={product.status} /> : null}
        {preview ? (
          <PriceBreakdown price={preview} />
        ) : (
          <p className="bg-bone text-muted rounded-lg p-5 text-[14px]">
            Isi harga toko dan harga jual untuk melihat rincian seperti di situs.
          </p>
        )}
        {photoCount === 0 ? (
          <p className="text-muted text-[13px]">
            Produk butuh minimal satu foto sebelum bisa tayang.
          </p>
        ) : null}
      </aside>

      <div className="border-line fixed inset-x-0 bottom-[72px] z-30 border-t bg-white/95 px-4 py-3 backdrop-blur md:bottom-0 md:left-[272px] md:px-9">
        {error && !error.field ? (
          <p role="alert" className="text-rasp mb-2 text-[13px] font-semibold">
            {error.message}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Button
            type="submit"
            variant="outline"
            loading={saving === "draft"}
            loadingLabel="Menyimpan…"
          >
            Simpan draf
          </Button>
          <Button
            type="button"
            onClick={() => void submit("publish")}
            loading={saving === "publish"}
            loadingLabel="Menerbitkan…"
          >
            Simpan dan terbitkan
          </Button>
        </div>
      </div>
    </form>
  );
}
