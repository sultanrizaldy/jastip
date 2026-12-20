"use client";

import { useState, type ReactNode } from "react";
import { HandNote } from "@/components/brand/hand-note";
import { PenUnderline } from "@/components/brand/pen-underline";
import { Polaroid } from "@/components/brand/polaroid";
import { Reveal } from "@/components/brand/reveal";
import { Ring } from "@/components/brand/ring";
import { Sticker } from "@/components/brand/sticker";
import { Wordmark } from "@/components/brand/wordmark";
import { PriceBlock, PriceBreakdown, SavingsBars } from "@/components/catalog/price";
import { ProductCard } from "@/components/catalog/product-card";
import { ProductGridSkeleton } from "@/components/catalog/product-grid";
import { ProductImage } from "@/components/catalog/product-image";
import { CategoryTile, ShopAllTile, StepCard } from "@/components/catalog/tiles";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { WhatsAppFallback } from "@/components/states/whatsapp-fallback";
import {
  Accordion,
  Alert,
  Badge,
  Breadcrumb,
  Button,
  ButtonLink,
  Checkbox,
  Chip,
  ConfirmDialog,
  IconButton,
  IconHeart,
  IconPlus,
  IconSearch,
  IconWhatsApp,
  PillInput,
  Radio,
  RemovableChip,
  SelectField,
  Sheet,
  Skeleton,
  Stepper,
  TextArea,
  TextField,
  TextLink,
  Toggle,
  toast,
  type BadgeKind,
} from "@/components/ui";
import { fixtureProducts } from "@/lib/dev-fixtures";

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="border-line border-t py-10">
      <h2
        id={`${id}-h`}
        className="text-rasp mb-6 text-[11px] font-bold tracking-[0.14em] uppercase"
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

const badges: [BadgeKind, string][] = [
  ["new", "New"],
  ["off", "−70%"],
  ["save", "Save 66%"],
  ["lastCall", "Last call"],
  ["restock", "Restock"],
  ["preorder", "Pre-order"],
  ["soldOut", "Sold out"],
  ["under", "Under 1.5jt"],
];

export function GalleryClient() {
  const [qty, setQty] = useState(1);
  const [chip, setChip] = useState(true);
  const [toggle, setToggle] = useState(true);
  const [sheet, setSheet] = useState(false);
  const [dialog, setDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [chips, setChips] = useState(["Brand: Nike", "Size: 40"]);
  const [p1, p2, p3, p4] = fixtureProducts;

  return (
    <main className="mx-auto max-w-[1440px] px-[var(--gutter)] py-10">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-muted text-[11px] font-bold tracking-[0.14em] uppercase">
            Dev · galeri komponen
          </p>
          <h1 className="font-display text-[44px] leading-none font-semibold md:text-[64px]">
            Pustaka <i className="text-rasp">komponen</i>
          </h1>
        </div>
        <Wordmark />
      </header>

      <Section id="buttons" title="Tombol">
        <div className="flex flex-wrap items-center gap-3">
          <Button size="lg">Primary lg</Button>
          <Button variant="outline">Outline md</Button>
          <Button variant="accent" size="sm">
            Accent sm
          </Button>
          <div className="on-dark bg-ink rounded-lg p-3">
            <Button variant="onDark">On dark</Button>
          </div>
          <Button disabled>Disabled</Button>
          <Button
            loading={loading}
            onClick={() => {
              setLoading(true);
              setTimeout(() => setLoading(false), 1500);
            }}
          >
            Send my order
          </Button>
          <Button variant="outline" icon={<IconWhatsApp size={18} />}>
            Send to admin via WhatsApp
          </Button>
          <ButtonLink
            href="#buttons"
            variant="primary"
            icon={<IconPlus size={16} />}
            iconPosition="end"
          >
            Add to Titipan
          </ButtonLink>
          <IconButton label="Cari">
            <IconSearch size={18} />
          </IconButton>
          <IconButton label="Save" variant="solid">
            <IconHeart size={18} />
          </IconButton>
          <TextLink href="#buttons">View all</TextLink>
        </div>
      </Section>

      <Section id="badges" title="Badge dan chip">
        <div className="flex flex-wrap gap-2">
          {badges.map(([k, l]) => (
            <Badge key={k} kind={k}>
              {l}
            </Badge>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <Chip selected={chip} onClick={() => setChip((v) => !v)}>
            Sneakers
          </Chip>
          <Chip>Slippers</Chip>
          {chips.map((c) => (
            <RemovableChip key={c} onRemove={() => setChips((cur) => cur.filter((x) => x !== c))}>
              {c}
            </RemovableChip>
          ))}
        </div>
      </Section>

      <Section id="forms" title="Input dan kontrol">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <TextField
            label="Size / note for admin"
            aside="Belum ada data ukuran"
            placeholder="Tulis ukuran yang kamu mau, mis. 40"
            hint="Admin akan cek ketersediaan ukuran di toko sebelum kamu bayar."
          />
          <TextField label="Nama" defaultValue="A" error="Isi ukuran atau tulis 'tanya admin'" />
          <SelectField label="Urutkan" defaultValue="new">
            <option value="new">Terbaru</option>
            <option value="price_asc">Harga terendah</option>
          </SelectField>
          <TextArea label="Catatan" placeholder="Warna lain juga boleh" />
          <div className="space-y-1">
            <PillInput placeholder="Search Samba, Campus, Crocs" aria-label="Cari produk" />
            <Stepper value={qty} onChange={setQty} className="mt-3" />
          </div>
          <div>
            <Checkbox label="Ingatkan aku kalau restock" />
            <Radio name="ful" label="Ambil langsung" defaultChecked />
            <Radio name="ful" label="Kurir" />
            <Toggle checked={toggle} onChange={setToggle} label="Tampilkan yang tersedia saja" />
          </div>
        </div>
      </Section>

      <Section id="feedback" title="Alert, toast, dialog, sheet, accordion">
        <div className="grid gap-4 md:grid-cols-2">
          <Alert tone="info" title="Estimasi">
            Total final dikonfirmasi admin setelah stok pasti.
          </Alert>
          <Alert
            tone="warn"
            title="Harga berubah"
            action={
              <Button size="sm" variant="outline">
                Lihat perubahan
              </Button>
            }
          >
            Harga di toko berubah sejak kamu menambahkan barang ini.
          </Alert>
          <Alert tone="error" title="Gagal mengirim">
            Cek koneksi, lalu coba lagi.
          </Alert>
          <Alert tone="success" title="Titipan terkirim">
            Admin akan membalas di WhatsApp.
          </Alert>
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button
            variant="outline"
            onClick={() => toast("Added to Titipan", { label: "View", onClick: () => {} })}
          >
            Toast
          </Button>
          <Button variant="outline" onClick={() => setDialog(true)}>
            Dialog
          </Button>
          <Button variant="outline" onClick={() => setSheet(true)}>
            Sheet
          </Button>
        </div>
        <Accordion
          className="mt-8"
          defaultOpen={["a"]}
          items={[
            {
              id: "a",
              title: "Kapan aku bayar?",
              content: "Setelah admin mengonfirmasi stok di toko. Tidak ada pembayaran di muka.",
            },
            {
              id: "b",
              title: "Bagaimana kalau barangnya habis?",
              content: "Admin memberi tahu dan kamu bisa memilih barang pengganti atau batal.",
            },
          ]}
        />
        <Sheet
          open={sheet}
          onOpenChange={setSheet}
          title="Titipan"
          footer={
            <Button fullWidth onClick={() => setSheet(false)}>
              Tutup
            </Button>
          }
        >
          <p className="text-ink-soft text-[14px]">Isi drawer. Fokus terkunci, Esc menutup.</p>
        </Sheet>
        <ConfirmDialog
          open={dialog}
          onOpenChange={setDialog}
          title="Kosongkan Titipan?"
          description="Semua barang di Titipan akan dihapus dari perangkat ini."
          confirmLabel="Kosongkan"
          onConfirm={() => toast("Titipan dikosongkan")}
        />
      </Section>

      <Section id="brand" title="Elemen khas brand">
        <div className="grid items-start gap-8 md:grid-cols-3">
          <Reveal className="bg-bone relative aspect-[4/5] overflow-hidden rounded-lg">
            <ProductImage
              path="/dev/ph-1.svg"
              alt="Contoh foto dengan ring dan catatan tangan"
              sizes="(min-width: 768px) 30vw, 90vw"
            />
            <Ring box={{ x: 52, y: 22, w: 22, h: 17 }} />
            <HandNote text="−70% langsung di toko JPO!" className="top-[48%] left-[8%]" />
          </Reveal>
          <div className="space-y-8">
            <h3 className="font-display text-[44px] leading-[0.95] font-semibold md:text-[56px]">
              Up to{" "}
              <PenUnderline>
                <i className="text-rasp">70% off</i>
              </PenUnderline>
            </h3>
            <Sticker value="70%" ringText="UP TO 70% OFF •" label="Diskon sampai 70 persen" />
          </div>
          <div className="relative h-72">
            <Polaroid rotate={-5} className="absolute top-0 left-0 w-44">
              <div className="relative aspect-[4/5]">
                <ProductImage path="/dev/ph-2.svg" alt="" sizes="180px" />
              </div>
            </Polaroid>
            <Polaroid rotate={5} className="absolute top-10 left-28 w-44">
              <div className="relative aspect-[4/5]">
                <ProductImage path="/dev/ph-3.svg" alt="" sizes="180px" />
              </div>
            </Polaroid>
          </div>
        </div>
      </Section>

      <Section id="price" title="Harga">
        {p1 ? (
          <div className="grid gap-8 md:grid-cols-2">
            <div className="space-y-6">
              <PriceBlock price={p1.price} />
              <SavingsBars selling={p1.price.selling} ecommerce={p1.price.ecommerce ?? 0} />
            </div>
            <PriceBreakdown price={p1.price} />
          </div>
        ) : null}
      </Section>

      <Section id="cards" title="Kartu produk">
        <ul className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-4 md:gap-x-5">
          {[p1, p2, p3, p4].map((p) =>
            p ? (
              <li key={p.id}>
                <ProductCard product={p} />
              </li>
            ) : null,
          )}
        </ul>
        <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
          <CategoryTile name="Sneakers" href="#cards" count={85} imagePath="/dev/ph-2.svg" />
          <CategoryTile name="Bags" href="#cards" count={10} imagePath="/dev/ph-4.svg" />
          <ShopAllTile href="#cards" count={98} />
          <StepCard n={1} title="Pilih barangnya">
            Masukkan ke Titipan, ukuran boleh diisi nanti.
          </StepCard>
        </div>
      </Section>

      <Section id="nav" title="Breadcrumb dan loading">
        <Breadcrumb
          items={[
            { label: "Home", href: "#" },
            { label: "Sneakers", href: "#" },
            { label: "Adidas", href: "#" },
            { label: "Campus 00s" },
          ]}
        />
        <div className="mt-6 flex gap-4">
          <Skeleton className="h-12 w-48" rounded="rounded-pill" />
          <Skeleton className="h-12 w-32" rounded="rounded-pill" />
        </div>
        <ProductGridSkeleton count={4} className="mt-8 md:grid-cols-4" />
      </Section>

      <Section id="states" title="Kosong, error, WhatsApp">
        <div className="grid gap-8 lg:grid-cols-2">
          <EmptyState
            title="Belum ketemu"
            accent="“Samba pink”"
            action={
              <ButtonLink href="#states" icon={<IconWhatsApp size={18} />}>
                Ask admin to find it
              </ButtonLink>
            }
          >
            Coba kata lain, atau minta admin mencarikannya langsung di toko.
          </EmptyState>
          <ErrorState
            code="404"
            title="Halaman ini tidak ada"
            action={<ButtonLink href="/">Back to home</ButtonLink>}
          >
            Mungkin tautannya sudah berubah atau barangnya sudah diturunkan.
          </ErrorState>
          <ErrorState
            code="500"
            title="Ada yang salah di sisi kami"
            reference="JP-7K2Q9"
            action={
              <ButtonLink href="/" variant="outline">
                Coba lagi
              </ButtonLink>
            }
          >
            Titipan kamu tetap aman di perangkat ini.
          </ErrorState>
          <WhatsAppFallback
            number="6285121804117"
            message={
              "Halo Jastip Premium, aku mau titip:\n1. Adidas Campus 00s (Green) · size 40 · 1x · Rp610.000\nEstimasi total: Rp610.000\nTolong dicek stoknya ya."
            }
          />
        </div>
      </Section>
    </main>
  );
}
