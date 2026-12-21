"use client";

import { useRef, useState } from "react";
import { ProductImage } from "@/components/catalog/product-image";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { deleteImage, registerImage, reorderImages } from "@/lib/actions/products";
import { compressImage } from "@/lib/admin/compress";
import type { AdminProductDetail } from "@/lib/admin/products";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { RingEditor } from "./ring-editor";

type Img = AdminProductDetail["images"][number];
type Job = { id: number; name: string; state: "uploading" | "done" | "failed"; file: File };

/**
 * Foto produk: ambil dari kamera atau galeri, kecilkan di klien, unggah langsung ke Storage,
 * lalu catat di database lewat server action. Unggahan gagal bisa diulang tanpa mengisi ulang form.
 */
export function PhotoManager({
  productId,
  initial,
  onChange,
}: {
  productId: string | null;
  initial: Img[];
  onChange?: (count: number) => void;
}) {
  const [images, setImages] = useState<Img[]>(initial);
  const [jobs, setJobs] = useState<Job[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const seq = useRef(0);
  const [editing, setEditing] = useState<string | null>(null);

  async function upload(job: Job) {
    if (!productId) return;
    setJobs((j) => j.map((x) => (x.id === job.id ? { ...x, state: "uploading" } : x)));
    try {
      const { blob, width, height } = await compressImage(job.file);
      const path = `${productId}/${crypto.randomUUID()}.webp`;
      const { error } = await createBrowserSupabase()
        .storage.from("product-images")
        .upload(path, blob, {
          contentType: "image/webp",
          upsert: false,
        });
      if (error) throw error;
      const res = await registerImage({ productId, path, width, height });
      if (!res.ok) throw new Error(res.error);
      setImages((cur) => {
        const next = [...cur, { id: res.data.id, path, alt: null, handNote: null, ring: null }];
        onChange?.(next.length);
        return next;
      });
      setJobs((j) => j.filter((x) => x.id !== job.id));
    } catch (e) {
      setJobs((j) => j.map((x) => (x.id === job.id ? { ...x, state: "failed" } : x)));
      toast(e instanceof Error ? e.message : "Unggahan gagal.");
    }
  }

  function pick(files: FileList | null) {
    if (!files) return;
    for (const file of Array.from(files)) {
      const job: Job = { id: ++seq.current, name: file.name, state: "uploading", file };
      setJobs((j) => [...j, job]);
      void upload(job);
    }
    if (input.current) input.current.value = "";
  }

  async function move(index: number, dir: -1 | 1) {
    const to = index + dir;
    if (to < 0 || to >= images.length) return;
    const next = [...images];
    [next[index], next[to]] = [next[to]!, next[index]!];
    setImages(next);
    const res = productId
      ? await reorderImages(
          productId,
          next.map((i) => i.id),
        )
      : null;
    if (res && !res.ok) toast(res.error);
  }

  async function remove(img: Img) {
    const res = await deleteImage(img.id);
    if (!res.ok) return toast(res.error);
    setImages((cur) => {
      const next = cur.filter((i) => i.id !== img.id);
      onChange?.(next.length);
      return next;
    });
  }

  if (!productId) {
    return (
      <p className="bg-bone text-muted rounded-md p-4 text-[14px]">
        Simpan sebagai draf dulu, lalu tambah foto. Foto pertama jadi cover.
      </p>
    );
  }

  return (
    <div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        multiple
        className="sr-only"
        id="photo-input"
        aria-label="Pilih foto produk"
        tabIndex={-1}
        onChange={(e) => pick(e.target.files)}
      />
      <Button type="button" size="lg" fullWidth onClick={() => input.current?.click()}>
        Ambil atau pilih foto
      </Button>

      {jobs.length > 0 ? (
        <ul className="mt-3 space-y-2" aria-label="Antrean unggah">
          {jobs.map((j) => (
            <li
              key={j.id}
              className="bg-bone flex items-center justify-between gap-3 rounded-md px-4 py-3 text-[13px]"
            >
              <span className="truncate">{j.name}</span>
              {j.state === "failed" ? (
                <button
                  type="button"
                  onClick={() => void upload(j)}
                  className="text-rasp font-semibold underline underline-offset-4"
                >
                  Coba lagi
                </button>
              ) : (
                <span className="text-muted">Mengunggah…</span>
              )}
            </li>
          ))}
        </ul>
      ) : null}

      {images.length > 0 ? (
        <ol className="mt-4 grid grid-cols-3 gap-3 md:grid-cols-4">
          {images.map((img, i) => (
            <li key={img.id} className="space-y-2">
              <div className="bg-bone relative aspect-[4/5] overflow-hidden rounded-md">
                <ProductImage path={img.path} alt={img.alt ?? `Foto ${i + 1}`} sizes="160px" />
                {i === 0 ? (
                  <span className="bg-ink absolute top-2 left-2 rounded-full px-2 py-1 text-[10px] font-bold tracking-wider text-white uppercase">
                    Cover
                  </span>
                ) : null}
              </div>
              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={() => void move(i, -1)}
                  disabled={i === 0}
                  aria-label={`Geser foto ${i + 1} ke depan`}
                  className="border-line-strong inline-grid size-11 place-items-center rounded-full border disabled:opacity-30"
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={() => void move(i, 1)}
                  disabled={i === images.length - 1}
                  aria-label={`Geser foto ${i + 1} ke belakang`}
                  className="border-line-strong inline-grid size-11 place-items-center rounded-full border disabled:opacity-30"
                >
                  →
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(img.id)}
                  aria-label={`Ring dan catatan foto ${i + 1}`}
                  className="border-line-strong inline-flex min-h-11 items-center rounded-full border px-3 text-[12px] font-semibold"
                >
                  {img.ring || img.handNote ? "Ring ✓" : "Ring"}
                </button>
                <button
                  type="button"
                  onClick={() => void remove(img)}
                  className="text-rasp inline-flex min-h-11 items-center px-2 text-[12px] font-semibold underline underline-offset-4"
                >
                  Hapus
                </button>
              </div>
            </li>
          ))}
        </ol>
      ) : null}
      {images.map((img) =>
        editing === img.id ? (
          <RingEditor
            key={img.id}
            image={img}
            open
            onOpenChange={(o) => !o && setEditing(null)}
            onSaved={(next) => setImages((cur) => cur.map((x) => (x.id === next.id ? next : x)))}
          />
        ) : null,
      )}
    </div>
  );
}
