"use client";

import * as Dialog from "@radix-ui/react-dialog";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Wordmark } from "@/components/brand/wordmark";
import { ProductImage } from "@/components/catalog/product-image";
import { Button, ButtonLink } from "@/components/ui/button";
import { IconArrowRight, IconClose, IconSearch, IconWhatsApp } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import { productAlt } from "@/lib/images";
import type { SearchEmpty, SearchHit, Suggestion } from "@/lib/queries/search";
import { SEARCH_MIN_CHARS, normalizeQuery, splitMatch } from "@/lib/search";
import { usePencarian } from "@/stores/pencarian";
import { useUi } from "@/stores/ui";
import { useHydrated } from "@/lib/use-hydrated";

interface LiveResult {
  q: string;
  suggestions: Suggestion[];
  products: SearchHit[];
  total: number;
  waUrl: string;
}

interface Option {
  id: string;
  href: string;
  remember?: string;
}

function Match({ text, q }: { text: string; q: string }) {
  const [a, m, b] = splitMatch(text, q);
  return (
    <>
      {a}
      {m ? <b className="font-extrabold">{m}</b> : null}
      {b}
    </>
  );
}

function Heading({
  children,
  aside,
  inListbox,
}: {
  children: React.ReactNode;
  aside?: React.ReactNode;
  /** Di dalam listbox, judul tidak boleh jadi heading; grup di sekitarnya yang memberi nama. */
  inListbox?: boolean;
}) {
  return (
    <div className="mb-2 flex items-center justify-between">
      <h3
        role={inListbox ? "presentation" : undefined}
        className="text-muted text-[11px] font-bold tracking-[0.14em] uppercase"
      >
        {children}
      </h3>
      {aside}
    </div>
  );
}

function HitTile({
  hit,
  option,
  active,
  onPick,
}: {
  hit: SearchHit;
  option: Option;
  active: boolean;
  onPick: (o: Option) => void;
}) {
  return (
    <Link
      id={option.id}
      role="option"
      aria-selected={active}
      href={option.href}
      onClick={() => onPick(option)}
      className={cn("block min-w-0 rounded-[18px] outline-offset-4", active && "bg-bone")}
    >
      <div className="bg-bone relative aspect-[4/5] overflow-hidden rounded-[18px]">
        {hit.image ? (
          <ProductImage
            path={hit.image.path}
            alt={productAlt({ brand: hit.brand, name: hit.name, color: hit.color }, hit.image.alt)}
            sizes="(min-width: 768px) 14vw, 44vw"
          />
        ) : null}
        {hit.soldOut ? (
          <span className="bg-ink absolute bottom-2 left-2 rounded-full px-3 py-1.5 text-[10px] font-bold tracking-[0.14em] text-white uppercase">
            Habis
          </span>
        ) : null}
      </div>
      <p className="text-muted mt-2.5 text-[11px] font-semibold tracking-[0.14em] uppercase">
        {hit.brand}
      </p>
      <p className="text-[13px] leading-tight font-semibold">{hit.name}</p>
      <p className="mt-1 text-[13px] font-semibold">
        {formatRupiah(hit.price)}
        {hit.strike ? (
          <span className="text-muted ml-1.5 font-normal line-through">
            {formatRupiah(hit.strike)}
          </span>
        ) : null}
      </p>
      {hit.savePct ? (
        <p className="text-rasp mt-0.5 text-[12px] font-semibold">Save {hit.savePct}% vs online</p>
      ) : null}
    </Link>
  );
}

/** Overlay pencarian (S1): saran, empat produk teratas, keadaan kosong, dan jalan keluar ke WhatsApp. */
export function SearchOverlay() {
  const open = useUi((s) => s.searchOpen);
  const setOpen = useUi((s) => s.setSearchOpen);
  const router = useRouter();
  const hydrated = useHydrated();
  const recent = usePencarian((s) => s.recent);
  const pushRecent = usePencarian((s) => s.push);
  const removeRecent = usePencarian((s) => s.remove);
  const clearRecent = usePencarian((s) => s.clear);

  const [q, setQ] = useState("");
  const [live, setLive] = useState<LiveResult | null>(null);
  const [failed, setFailed] = useState(false);
  const [empty, setEmpty] = useState<SearchEmpty | null>(null);
  const [active, setActive] = useState(-1);

  const nq = normalizeQuery(q);
  const searching = nq.length >= SEARCH_MIN_CHARS;
  const current = searching && live?.q === nq ? live : null;
  const loading = searching && !current && !failed;

  // Keadaan sebelum mengetik: diambil sekali saat overlay pertama dibuka.
  useEffect(() => {
    if (!open || empty) return;
    const ctl = new AbortController();
    fetch("/api/search", { signal: ctl.signal })
      .then((r) => (r.ok ? (r.json() as Promise<SearchEmpty>) : null))
      .then((d) => d && setEmpty(d))
      .catch(() => undefined);
    return () => ctl.abort();
  }, [open, empty]);

  // Hasil mengetik, dengan jeda 150 ms. Respons lama dibatalkan oleh AbortController.
  useEffect(() => {
    if (!open || !searching) return;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(nq)}`, { signal: ctl.signal })
        .then((r) => (r.ok ? (r.json() as Promise<LiveResult>) : Promise.reject(new Error("bad"))))
        .then((d) => {
          setFailed(false);
          setLive(d);
        })
        .catch((e: unknown) => {
          if (!(e instanceof DOMException && e.name === "AbortError")) setFailed(true);
        });
    }, 150);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [open, searching, nq]);

  const options = useMemo<Option[]>(() => {
    if (!current) return [];
    const out: Option[] = current.suggestions.map((s, i) => ({
      id: `so-s${i}`,
      href: s.href,
      remember: s.kind === "product" ? s.label : undefined,
    }));
    current.products.forEach((p, i) =>
      out.push({ id: `so-p${i}`, href: `/produk/${p.slug}`, remember: `${p.brand} ${p.name}` }),
    );
    if (current.total > 0) {
      out.push({ id: "so-all", href: `/katalog?q=${encodeURIComponent(nq)}`, remember: nq });
    }
    return out;
  }, [current, nq]);

  const reset = () => {
    setQ("");
    setActive(-1);
    setFailed(false);
  };

  const go = (href: string, remember?: string) => {
    if (remember) pushRecent(remember);
    setOpen(false);
    reset();
    router.push(href);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (options.length === 0) return;
      e.preventDefault();
      const dir = e.key === "ArrowDown" ? 1 : -1;
      setActive((a) => (a + dir + options.length + (a < 0 && dir < 0 ? 1 : 0)) % options.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const o = active >= 0 ? options[active] : undefined;
      if (o) go(o.href, o.remember);
      else if (searching) go(`/katalog?q=${encodeURIComponent(nq)}`, nq);
    }
  };

  const status = !searching
    ? ""
    : loading
      ? "Mencari"
      : current
        ? current.total > 0
          ? `${current.total} hasil`
          : "Tidak ada hasil"
        : "Pencarian gagal. Coba lagi.";

  const suggestionCount = current?.suggestions.length ?? 0;
  const onPick = (o: Option) => {
    if (o.remember) pushRecent(o.remember);
    setOpen(false);
    reset();
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) reset();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="overlay-in bg-ink/55 fixed inset-0 z-[60] data-[state=closed]:animate-[fade-out_160ms_var(--ease-in-out)_forwards] data-[state=open]:animate-[fade-in_160ms_var(--ease-in-out)]" />
        <Dialog.Content
          aria-describedby={undefined}
          className="panel-in fixed inset-0 z-[60] flex flex-col bg-white outline-none data-[state=closed]:animate-[drop-out_240ms_var(--ease-in-out)_forwards] data-[state=open]:animate-[drop-in_240ms_var(--ease-out)] md:inset-x-0 md:top-0 md:bottom-auto md:max-h-[88dvh] md:rounded-b-[36px]"
        >
          <Dialog.Title className="sr-only">Cari barang</Dialog.Title>
          <div className="mx-auto flex w-full max-w-[1440px] flex-col px-4 md:px-[var(--gutter)]">
            <div className="grid h-[68px] grid-cols-[1fr_auto] items-center gap-3 md:h-[84px] md:grid-cols-[1fr_minmax(0,720px)_1fr]">
              <span className="hidden md:block">
                <Wordmark />
              </span>
              <div className="border-ink flex h-12 min-w-0 items-center gap-3 rounded-full border-[1.5px] bg-white pr-2 pl-5 md:h-14">
                <IconSearch size={20} className="shrink-0" />
                <input
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value.slice(0, 80));
                    setActive(-1);
                  }}
                  onKeyDown={onKeyDown}
                  role="combobox"
                  aria-expanded={options.length > 0}
                  aria-controls="search-options"
                  aria-autocomplete="list"
                  aria-activedescendant={active >= 0 ? options[active]?.id : undefined}
                  aria-label="Cari barang"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  enterKeyHint="search"
                  placeholder="Search Samba, Campus, Crocs"
                  className="placeholder:text-muted min-w-0 flex-1 bg-transparent text-[16px] outline-none md:text-[18px]"
                />
                {q ? (
                  <button
                    type="button"
                    onClick={() => {
                      setQ("");
                      setActive(-1);
                    }}
                    aria-label="Hapus kata kunci"
                    className="bg-bone inline-grid size-8 shrink-0 place-items-center rounded-full"
                  >
                    <IconClose size={16} />
                  </button>
                ) : null}
              </div>
              <Dialog.Close className="hover:bg-bone flex min-h-11 items-center justify-end gap-2.5 rounded-full px-3 text-[12px] font-bold tracking-[0.14em] uppercase">
                Tutup
                <kbd className="border-line-strong text-muted hidden rounded-[7px] border border-b-2 px-1.5 py-0.5 text-[11px] font-semibold tracking-normal normal-case md:inline">
                  Esc
                </kbd>
              </Dialog.Close>
            </div>
          </div>

          <p aria-live="polite" className="sr-only">
            {status}
          </p>

          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-[1440px] px-4 pt-2 pb-8 md:px-[var(--gutter)] md:pb-10">
              {!searching ? (
                <div className="grid gap-8 md:grid-cols-[380px_minmax(0,1fr)] md:gap-14">
                  <div className="space-y-7">
                    {hydrated && recent.length > 0 ? (
                      <section aria-label="Pencarian terakhir">
                        <Heading
                          aside={
                            <button
                              type="button"
                              onClick={clearRecent}
                              className="text-muted min-h-11 text-[12px] underline"
                            >
                              Hapus semua
                            </button>
                          }
                        >
                          Pencarian terakhir
                        </Heading>
                        <ul className="flex flex-wrap gap-2">
                          {recent.map((r) => (
                            <li
                              key={r}
                              className="border-line-strong inline-flex h-11 items-center rounded-full border bg-white pl-4"
                            >
                              <button
                                type="button"
                                onClick={() => setQ(r)}
                                className="text-[13px] font-semibold"
                              >
                                {r}
                              </button>
                              <button
                                type="button"
                                onClick={() => removeRecent(r)}
                                aria-label={`Hapus ${r} dari pencarian terakhir`}
                                className="inline-grid size-11 place-items-center"
                              >
                                <IconClose size={14} />
                              </button>
                            </li>
                          ))}
                        </ul>
                      </section>
                    ) : null}
                    {empty ? (
                      <section aria-label="Pilihan minggu ini">
                        <Heading>Pilihan minggu ini</Heading>
                        <ol>
                          {empty.popular.map((p, i) => (
                            <li key={p.href}>
                              <Link
                                href={p.href}
                                onClick={() => setOpen(false)}
                                className="hover:bg-bone grid min-h-12 grid-cols-[34px_1fr] items-center rounded-[14px] px-3.5 text-[15px]"
                              >
                                <span className="font-display text-rasp text-[26px] leading-none font-semibold">
                                  {i + 1}
                                </span>
                                {p.label}
                              </Link>
                            </li>
                          ))}
                        </ol>
                      </section>
                    ) : null}
                  </div>
                  <div className="space-y-7">
                    {empty ? (
                      <section aria-label="Brand">
                        <Heading>Brand</Heading>
                        <ul className="flex flex-wrap gap-2.5">
                          {empty.brands.map((b) => (
                            <li key={b.slug}>
                              <Link
                                href={`/brand/${b.slug}`}
                                onClick={() => setOpen(false)}
                                className="border-line-strong hover:bg-bone inline-flex h-11 items-center rounded-full border px-4 text-[13px] font-semibold"
                              >
                                {b.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </section>
                    ) : null}
                    <section aria-label="Koleksi">
                      <Heading>Koleksi</Heading>
                      <Link
                        href="/katalog?sort=save"
                        onClick={() => setOpen(false)}
                        className="bg-blush flex min-h-[120px] items-end justify-between rounded-[28px] p-6 md:min-h-[200px]"
                      >
                        <span>
                          <span className="text-muted block text-[11px] font-bold tracking-[0.14em] uppercase">
                            Hemat terbesar
                          </span>
                          <span className="font-display block text-[38px] leading-[0.95] font-semibold md:text-[52px]">
                            Best savings
                          </span>
                        </span>
                        <IconArrowRight size={22} />
                      </Link>
                    </section>
                  </div>
                </div>
              ) : loading ? (
                <p className="text-muted py-10 text-[14px]">Mencari…</p>
              ) : failed && !current ? (
                <div className="py-10">
                  <p className="text-[15px]">
                    Pencarian belum bisa dijalankan. Coba lagi sebentar.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-4"
                    onClick={() => setFailed(false)}
                  >
                    Coba lagi
                  </Button>
                </div>
              ) : current && current.total === 0 ? (
                <div className="grid gap-8 py-4 md:grid-cols-[minmax(0,1fr)_520px] md:gap-14">
                  <div>
                    <p className="font-display text-[48px] leading-[0.95] font-semibold md:text-[76px]">
                      Tidak ketemu <i className="text-rasp">“{q.trim()}”</i>
                    </p>
                    <p className="mt-4 max-w-[520px] text-[15px] leading-relaxed text-[#3E3338]">
                      Cek ejaannya, atau coba nama merek.
                    </p>
                  </div>
                  <div className="bg-blush rounded-[28px] p-7">
                    <p className="font-hand text-rasp inline-block -rotate-2 text-[30px] leading-none">
                      nggak ada di katalog?
                    </p>
                    <p className="font-display mt-2 text-[34px] leading-[1.02] font-semibold">
                      Kami cariin langsung di JPO
                    </p>
                    <p className="mt-3 mb-5 text-[14px] leading-relaxed text-[#3E3338]">
                      Kirim nama atau foto barangnya. Admin cek ketersediaan di toko, lalu kabari
                      kamu lewat WhatsApp.
                    </p>
                    <ButtonLink
                      href={current.waUrl}
                      external
                      size="lg"
                      icon={<IconWhatsApp size={18} />}
                    >
                      Tanya admin di WhatsApp
                    </ButtonLink>
                  </div>
                </div>
              ) : current ? (
                <div
                  id="search-options"
                  role="listbox"
                  aria-label="Hasil pencarian"
                  className="grid gap-6 md:grid-cols-[380px_minmax(0,1fr)] md:gap-14"
                >
                  <div role="group" aria-label="Saran">
                    <Heading inListbox>Saran</Heading>
                    <div className="space-y-0.5">
                      {current.suggestions.map((s, i) => {
                        const o = options[i]!;
                        return (
                          <Link
                            key={s.href + s.label}
                            id={o.id}
                            role="option"
                            aria-selected={active === i}
                            href={s.href}
                            onClick={() => onPick(o)}
                            className={cn(
                              "flex min-h-12 items-center gap-3 rounded-[14px] px-3.5 text-[15px]",
                              active === i ? "bg-bone" : "hover:bg-bone",
                            )}
                          >
                            <IconSearch size={16} className="text-muted shrink-0" />
                            <span className="min-w-0 flex-1 truncate">
                              <Match text={s.label} q={q.trim()} />
                            </span>
                            {s.kind === "brand" ? (
                              <span className="text-muted text-[12px]">Brand</span>
                            ) : null}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                  <div role="group" aria-label="Produk">
                    <Heading
                      inListbox
                      aside={
                        options.some((o) => o.id === "so-all") ? (
                          <Link
                            id="so-all"
                            role="option"
                            aria-selected={options[active]?.id === "so-all"}
                            href={`/katalog?q=${encodeURIComponent(nq)}`}
                            onClick={() => onPick({ id: "so-all", href: "", remember: nq })}
                            className="inline-flex min-h-11 items-center gap-2 text-[12px] font-bold tracking-[0.14em] uppercase"
                          >
                            Lihat semua hasil <IconArrowRight size={16} />
                          </Link>
                        ) : null
                      }
                    >
                      Produk
                    </Heading>
                    <div className="grid grid-cols-2 gap-x-3.5 gap-y-6 md:grid-cols-4 md:gap-x-5">
                      {current.products.map((p, i) => {
                        const o = options[suggestionCount + i]!;
                        return (
                          <HitTile
                            key={p.id}
                            hit={p}
                            option={o}
                            active={active === suggestionCount + i}
                            onPick={onPick}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function editable(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  return el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
}

let shortcutsInstalled = false;

/** Pintasan `/` dan Ctrl/⌘ K. Dipasang sekali setelah modul ini dimuat (saat idle), supaya tidak membebani JS awal. */
export function installSearchShortcuts() {
  if (shortcutsInstalled) return;
  shortcutsInstalled = true;
  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if ((k === "k" && (e.metaKey || e.ctrlKey)) || (k === "/" && !editable(e.target))) {
      e.preventDefault();
      useUi.getState().setSearchOpen(true);
    }
  });
}
