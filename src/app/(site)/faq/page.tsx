import type { Metadata } from "next";
import { Accordion } from "@/components/ui/accordion";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { ButtonLink } from "@/components/ui/button";
import { IconWhatsApp } from "@/components/ui/icons";
import { renderInline } from "@/lib/markdown";
import { FAQ_GROUPS, listFaqs } from "@/lib/queries/pages";
import { getPublicSettings } from "@/lib/queries/settings";
import { buildWaUrl } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Pertanyaan yang sering ditanyakan soal jasa titip, pembayaran, dan pengiriman.",
  alternates: { canonical: "/faq" },
};

export default async function FaqPage() {
  const [faqs, settings] = await Promise.all([listFaqs(), getPublicSettings()]);
  const groups = FAQ_GROUPS.map((g) => ({
    ...g,
    items: faqs.filter((f) => f.group === g.id).sort((a, b) => a.sortOrder - b.sortOrder),
  })).filter((g) => g.items.length > 0);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };

  return (
    <div className="mx-auto max-w-[1440px] px-[var(--gutter)] py-8 md:py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "FAQ" }]} />
      <h1 className="font-display mt-4 text-[44px] leading-none font-semibold md:text-[72px]">
        Good to <i className="text-rasp">know</i>
      </h1>

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-16">
        <nav aria-label="Kategori FAQ" className="lg:sticky lg:top-28 lg:self-start">
          <ul className="flex [scrollbar-width:none] gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-1 lg:overflow-visible">
            {groups.map((g) => (
              <li key={g.id}>
                <a
                  href={`#${g.id}`}
                  className="rounded-pill border-line-strong hover:bg-bone inline-flex min-h-11 items-center border px-4 text-[13px] font-semibold whitespace-nowrap lg:border-0 lg:px-0 lg:hover:bg-transparent lg:hover:underline"
                >
                  {g.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          {groups.length === 0 ? (
            <p className="text-muted text-[15px]">
              FAQ belum diisi. Tanya admin langsung lewat WhatsApp.
            </p>
          ) : (
            groups.map((g) => (
              <section
                key={g.id}
                id={g.id}
                aria-labelledby={`h-${g.id}`}
                className="mb-12 scroll-mt-28"
              >
                <h2
                  id={`h-${g.id}`}
                  className="font-display mb-4 text-[32px] leading-none font-semibold md:text-[40px]"
                >
                  {g.label}
                </h2>
                <Accordion
                  multiple={false}
                  items={g.items.map((f) => ({
                    id: f.id,
                    title: f.question,
                    content: <p className="leading-relaxed">{renderInline(f.answer)}</p>,
                  }))}
                />
              </section>
            ))
          )}

          <div className="bg-blush rounded-[28px] p-7 md:p-9">
            <p className="font-display text-[34px] leading-none font-semibold">
              Masih <i className="text-rasp">ada</i> yang mau ditanya?
            </p>
            <p className="mt-3 max-w-[460px] text-[15px] leading-relaxed text-[#3E3338]">
              Tanya admin langsung. Balasan biasanya di jam balas yang tertera di WhatsApp.
            </p>
            <ButtonLink
              href={buildWaUrl(settings.whatsapp.number, "Halo admin, aku mau tanya soal jastip")}
              external
              icon={<IconWhatsApp size={18} />}
              className="mt-5"
            >
              Tanya admin
            </ButtonLink>
          </div>
        </div>
      </div>
    </div>
  );
}
