import type { PublicSettings } from "@/lib/queries/settings";

export function TrustStrip({ points }: { points: PublicSettings["trustPoints"] }) {
  if (points.length === 0) return null;
  return (
    <section aria-label="Kenapa titip di sini" className="border-line border-y bg-white">
      <ul className="mx-auto grid max-w-[1440px] grid-cols-2 gap-x-4 gap-y-6 px-[var(--gutter)] py-7 md:grid-cols-4">
        {points.map((p) => (
          <li key={p.title}>
            <p className="font-display text-[22px] leading-tight font-semibold md:text-[26px]">
              {p.title}
            </p>
            <p className="text-muted mt-1 text-[13px]">{p.subtitle}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
