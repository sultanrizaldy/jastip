import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { renderMarkdown } from "@/lib/markdown";
import { getStaticPage } from "@/lib/queries/pages";

type Params = Promise<{ slug: string }>;

const dateFmt = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" });

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const page = await getStaticPage((await params).slug);
  if (!page) return { title: "Halaman tidak ditemukan", robots: { index: false } };
  return {
    title: page.seoTitle ?? page.title,
    description: page.seoDescription ?? undefined,
    alternates: { canonical: `/${page.slug}` },
  };
}

/** Halaman statis (cara kerja, tentang, kontak, privasi, syarat). Hanya yang sudah tayang; selain itu 404. */
export default async function StaticPageRoute({ params }: { params: Params }) {
  const { slug } = await params;
  const page = await getStaticPage(slug);
  if (!page) notFound();
  const { nodes, toc } = renderMarkdown(page.bodyMd);

  return (
    <div className="mx-auto max-w-[1440px] px-[var(--gutter)] py-8 md:py-12">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: page.title }]} />
      <h1 className="font-display mt-4 text-[44px] leading-none font-semibold md:text-[72px]">
        {page.title}
      </h1>
      <p className="text-muted mt-3 text-[13px]">
        Terakhir diperbarui {dateFmt.format(new Date(page.updatedAt))}
      </p>

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[240px_minmax(0,720px)] lg:gap-16">
        {toc.length > 1 ? (
          <nav aria-label="Isi halaman" className="lg:sticky lg:top-28 lg:self-start">
            <p className="text-muted mb-3 text-[11px] font-bold tracking-[0.14em] uppercase">
              Isi halaman
            </p>
            <ol className="space-y-1">
              {toc.map((t) => (
                <li key={t.id}>
                  <a
                    href={`#${t.id}`}
                    className="inline-flex min-h-11 items-center text-[14px] hover:underline"
                  >
                    {t.text}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        ) : (
          <span className="hidden lg:block" />
        )}
        <article>{nodes}</article>
      </div>
    </div>
  );
}
