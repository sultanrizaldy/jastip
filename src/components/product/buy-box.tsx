"use client";

import { useEffect, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { IconCheck } from "@/components/ui/icons";
import { Stepper } from "@/components/ui/controls";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { useFlash } from "@/lib/use-flash";
import type { ProductDetail } from "@/lib/queries/products";
import { buildWaUrl } from "@/lib/whatsapp";
import { useTitipan } from "@/stores/titipan";
import { useUi } from "@/stores/ui";

/** Pilih ukuran, jumlah, lalu "Add to Titipan". Di mobile tombolnya menempel di bawah layar. */
export function BuyBox({ product, waNumber }: { product: ProductDetail; waNumber: string }) {
  const add = useTitipan((s) => s.add);
  const openTitipan = useUi((s) => s.setTitipanOpen);
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [added, flash] = useFlash();

  // Di mobile tombol beli menempel di bawah; toast naik di atasnya supaya tidak menutupnya.
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const apply = () =>
      document.documentElement.style.setProperty("--sticky-bar", mq.matches ? "84px" : "0px");
    apply();
    mq.addEventListener("change", apply);
    return () => {
      mq.removeEventListener("change", apply);
      document.documentElement.style.removeProperty("--sticky-bar");
    };
  }, []);

  const soldOut = product.status !== "available";
  const needsSize = product.variants.length > 0;
  const name = `${product.brand.name} ${product.name}`;

  function submit() {
    if (needsSize && !size) {
      setError("Pilih ukuran dulu, atau tanya admin.");
      return;
    }
    setError(null);
    const result = add({
      productId: product.id,
      slug: product.slug,
      brand: product.brand.name,
      name: product.name,
      color: product.color,
      size,
      qty,
      hintPrice: product.price.effective,
      coverPath: product.cover?.path ?? null,
    });
    if (result === "full") {
      toast("Titipan penuh (maks 30 barang). Kirim dulu, lalu tambah lagi.");
      return;
    }
    flash();
    toast(result === "merged" ? "Jumlah ditambah di Titipan" : "Added to Titipan", {
      label: "View",
      onClick: () => openTitipan(true),
    });
  }

  const askUrl = buildWaUrl(
    waNumber,
    `Halo, aku mau tanya soal ${name}${product.color ? ` (${product.color})` : ""}.`,
  );

  const notifyUrl = buildWaUrl(
    waNumber,
    `Halo, kabari aku kalau ${name}${product.color ? ` (${product.color})` : ""} restock ya.`,
  );

  return (
    <div>
      {needsSize ? (
        <fieldset>
          <legend className="mb-2 text-[13px] font-bold tracking-[0.1em] uppercase">Size</legend>
          <div className="flex flex-wrap gap-2">
            {product.variants.map((v) => (
              <Chip
                key={v.id}
                selected={size === v.size}
                disabled={v.state === "out"}
                onClick={() => {
                  setSize(v.size);
                  setError(null);
                }}
                className={cn(v.state === "out" && "line-through opacity-50")}
              >
                {v.size}
                {v.state === "out" ? <span className="sr-only"> (habis)</span> : null}
                {v.state === "limited" ? (
                  <span className="text-rasp ml-1.5 text-[10px]">sisa sedikit</span>
                ) : null}
              </Chip>
            ))}
          </div>
          {error ? (
            <p role="alert" className="text-rasp mt-2 text-[13px] font-semibold">
              {error}
            </p>
          ) : null}
        </fieldset>
      ) : null}

      <div className="mt-6 flex items-center gap-3">
        <Stepper value={qty} onChange={setQty} label={`Jumlah ${name}`} />
      </div>

      <div
        className={cn(
          "mt-6 flex flex-col gap-3",
          "max-md:border-line max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-30 max-md:mt-0 max-md:border-t max-md:bg-white/95 max-md:px-[var(--gutter)] max-md:py-3 max-md:backdrop-blur",
        )}
      >
        {soldOut ? (
          <div id="notify" className="scroll-mt-28">
            <ButtonLink
              href={notifyUrl}
              external
              fullWidth
              size="lg"
              data-track="wa_click"
              data-track-kind="restock"
              data-track-product={product.id}
            >
              Notify me
            </ButtonLink>
            <p className="text-muted mt-2 text-center text-[12px]">
              Kamu chat admin lewat WhatsApp dan dikabari kalau barangnya masuk lagi. Nomormu tidak
              disimpan di situs ini.
            </p>
          </div>
        ) : (
          <Button size="lg" fullWidth onClick={submit} aria-live="polite">
            <span
              key={added ? "added" : "idle"}
              className={cn("inline-flex items-center gap-2", added && "pop")}
            >
              {added ? <IconCheck size={18} /> : null}
              {added ? "Added" : "Add to Titipan"}
            </span>
          </Button>
        )}
      </div>
      {!soldOut ? (
        <ButtonLink
          href={askUrl}
          external
          variant="outline"
          fullWidth
          className="mt-3"
          data-track="wa_click"
          data-track-kind="ask_admin"
          data-track-product={product.id}
        >
          Ask admin about this item
        </ButtonLink>
      ) : null}
    </div>
  );
}
