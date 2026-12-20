/** Kepala layar admin: eyebrow kapital rasp, judul serif dengan satu kata miring (ADMIN 18.2). */
export function PageHead({
  eyebrow,
  title,
  italic,
  actions,
}: {
  eyebrow: string;
  title: string;
  italic?: string;
  actions?: React.ReactNode;
}) {
  const parts = italic && title.includes(italic) ? title.split(italic) : [title];
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 md:mb-8">
      <div>
        <p className="text-rasp text-[11px] font-bold tracking-[0.14em] uppercase">{eyebrow}</p>
        <h1 className="font-display mt-1 text-[36px] leading-none font-semibold md:text-[46px]">
          {parts[0]}
          {parts.length > 1 ? <i className="text-rasp">{italic}</i> : null}
          {parts[1]}
        </h1>
      </div>
      {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
    </div>
  );
}
