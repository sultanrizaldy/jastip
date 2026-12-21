"use client";

import { useRef, useState } from "react";
import { Ring } from "@/components/brand/ring";
import { HandNote } from "@/components/brand/hand-note";
import { ProductImage } from "@/components/catalog/product-image";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { updateImageMeta } from "@/lib/actions/products";
import {
  RING_MIN,
  boxFromDrag,
  clampBox,
  perMilleToPercent,
  pointToPerMille,
  type RingBox,
} from "@/lib/admin/ring";

export interface EditableImage {
  id: string;
  path: string;
  alt: string | null;
  handNote: string | null;
  ring: RingBox | null;
}

const SLIDERS: { key: keyof RingBox; label: string; min: number }[] = [
  { key: "x", label: "Kiri", min: 0 },
  { key: "y", label: "Atas", min: 0 },
  { key: "w", label: "Lebar", min: RING_MIN },
  { key: "h", label: "Tinggi", min: RING_MIN },
];

/**
 * Editor penanda ring dan catatan tulisan tangan (MARKETING 3.9). Seret di atas label diskon asli;
 * pratinjau lingkaran tampil seketika. Slider disediakan sebagai alternatif tanpa seret (keyboard, a11y).
 */
export function RingEditor({
  image,
  open,
  onOpenChange,
  onSaved,
}: {
  image: EditableImage;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (next: EditableImage) => void;
}) {
  const [box, setBox] = useState<RingBox | null>(image.ring);
  const [note, setNote] = useState(image.handNote ?? "");
  const [alt, setAlt] = useState(image.alt ?? "");
  const [saving, setSaving] = useState(false);
  const surface = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);

  const at = (e: React.PointerEvent) =>
    pointToPerMille(e, surface.current!.getBoundingClientRect());

  async function save() {
    setSaving(true);
    const res = await updateImageMeta({
      imageId: image.id,
      alt: alt.trim() || null,
      handNote: note.trim() || null,
      ring: box,
    });
    setSaving(false);
    if (!res.ok) {
      toast(res.error);
      return;
    }
    onSaved({ ...image, alt: alt.trim() || null, handNote: note.trim() || null, ring: box });
    toast("Penanda foto disimpan");
    onOpenChange(false);
  }

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Ring dan catatan foto"
      description="Seret di atas label diskon di foto. Ring hanya tampil di halaman produk dan hero."
      footer={
        <Button
          type="button"
          size="lg"
          fullWidth
          onClick={() => void save()}
          loading={saving}
          loadingLabel="Menyimpan…"
        >
          Simpan
        </Button>
      }
    >
      <div
        ref={surface}
        className="bg-bone relative mx-auto aspect-[4/5] w-full max-w-[420px] touch-none overflow-hidden rounded-lg select-none"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          start.current = at(e);
        }}
        onPointerMove={(e) => {
          if (start.current) setBox(boxFromDrag(start.current, at(e)));
        }}
        onPointerUp={() => {
          start.current = null;
        }}
        onPointerCancel={() => {
          start.current = null;
        }}
      >
        <ProductImage path={image.path} alt={alt || "Foto produk"} sizes="420px" />
        <Ring box={box ? perMilleToPercent(box) : null} className="text-white" />
        <HandNote text={note} className="bottom-[8%] left-[6%]" />
      </div>

      <fieldset className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3">
        <legend className="mb-2 text-[11px] font-bold tracking-[0.14em] uppercase">
          Posisi ring (tanpa seret)
        </legend>
        {SLIDERS.map(({ key, label, min }) => (
          <label key={key} className="flex flex-col gap-1 text-[12px] font-semibold">
            {label}
            <input
              type="range"
              min={min}
              max={1000}
              step={5}
              value={box?.[key] ?? (key === "w" || key === "h" ? 300 : 100)}
              onChange={(e) =>
                setBox(
                  clampBox({
                    ...(box ?? { x: 100, y: 100, w: 300, h: 300 }),
                    [key]: Number(e.target.value),
                  }),
                )
              }
              className="accent-rasp h-11"
            />
          </label>
        ))}
      </fieldset>
      <button
        type="button"
        onClick={() => setBox(null)}
        disabled={!box}
        className="text-rasp mt-2 inline-flex min-h-11 items-center text-[13px] font-semibold underline underline-offset-4 disabled:opacity-40"
      >
        Hapus ring
      </button>

      <div className="mt-4 space-y-4">
        <TextField
          label="Catatan tulisan tangan"
          value={note}
          maxLength={40}
          onChange={(e) => setNote(e.target.value)}
          aside={`${note.length}/40`}
          hint="Mis. “−70% langsung di toko JPO!”"
        />
        <TextField
          label="Teks alternatif"
          value={alt}
          maxLength={200}
          onChange={(e) => setAlt(e.target.value)}
          hint="Untuk pembaca layar. Jelaskan fotonya, bukan sekadar nama produk."
        />
      </div>
    </Sheet>
  );
}
