// Placeholder F0: membuktikan token desain terpasang. Beranda sebenarnya dibangun di F1.
const swatches = [
  { name: "ink", className: "bg-ink text-white" },
  { name: "bone", className: "bg-bone text-ink border border-line-strong" },
  { name: "blush", className: "bg-blush text-ink" },
  { name: "rasp", className: "bg-rasp text-white" },
  { name: "butter", className: "bg-butter text-ink" },
  { name: "lav", className: "bg-lav text-ink" },
] as const;

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[1440px] flex-col justify-center gap-8 px-[var(--gutter)] py-14">
      <p className="text-muted text-[11px] font-bold tracking-[0.14em] uppercase">
        Jastip Premium · v2 · Fondasi
      </p>
      <h1 className="font-display text-[60px] leading-[0.92] font-semibold md:text-[112px] md:leading-[0.9]">
        Titip dari <i className="text-rasp">Outlet</i>
      </h1>
      <p className="text-ink-soft max-w-xl text-base leading-relaxed md:text-lg">
        Fondasi proyek sudah berdiri. Katalog dan Titipan dibangun di fase berikutnya.
      </p>
      <ul className="flex flex-wrap gap-3" aria-label="Palet warna">
        {swatches.map((s) => (
          <li
            key={s.name}
            className={`${s.className} rounded-pill flex min-h-11 items-center px-5 text-[11px] font-bold tracking-[0.14em] uppercase`}
          >
            {s.name}
          </li>
        ))}
      </ul>
    </main>
  );
}
