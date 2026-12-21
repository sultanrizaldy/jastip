import type { ReactNode } from "react";
import { isSafeHref } from "./marketing/schedule";

/**
 * Markdown ringan untuk halaman statis dan FAQ. Hanya yang dibutuhkan: judul (## ###), paragraf,
 * daftar (- dan 1.), kutipan (> sebagai kotak "Singkatnya"), tebal, miring, dan tautan.
 * Dirender menjadi elemen React, tidak pernah HTML mentah, dan tautan tidak aman dibuang.
 */

export interface TocItem {
  id: string;
  text: string;
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "bagian";

const INLINE = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)\s]+\))/g;

export function renderInline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4)
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2)
      return <em key={i}>{part.slice(1, -1)}</em>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
    if (link) {
      const [, label, href] = link;
      if (!isSafeHref(href!)) return label;
      const external = /^https?:/i.test(href!);
      return (
        <a
          key={i}
          href={href}
          className="text-rasp underline underline-offset-4"
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        >
          {label}
        </a>
      );
    }
    return part;
  });
}

export function renderMarkdown(md: string): { nodes: ReactNode[]; toc: TocItem[] } {
  const nodes: ReactNode[] = [];
  const toc: TocItem[] = [];
  const seen = new Map<string, number>();
  const lines = md.replace(/\r\n?/g, "\n").split("\n");
  let i = 0;
  let key = 0;
  const id = (text: string) => {
    const base = slugify(text);
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return n === 0 ? base : `${base}-${n + 1}`;
  };

  while (i < lines.length) {
    const line = lines[i]!;
    if (!line.trim()) {
      i++;
      continue;
    }
    const h = /^(#{2,3})\s+(.+)$/.exec(line);
    if (h) {
      const text = h[2]!.trim();
      const hid = id(text);
      if (h[1] === "##") {
        toc.push({ id: hid, text });
        nodes.push(
          <h2
            key={key++}
            id={hid}
            className="font-display mt-12 scroll-mt-28 text-[32px] leading-[1.05] font-semibold first:mt-0 md:text-[40px]"
          >
            {text}
          </h2>,
        );
      } else {
        nodes.push(
          <h3 key={key++} id={hid} className="mt-8 scroll-mt-28 text-[18px] font-bold">
            {text}
          </h3>,
        );
      }
      i++;
      continue;
    }
    if (/^>\s?/.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i]!))
        buf.push(lines[i++]!.replace(/^>\s?/, ""));
      nodes.push(
        <aside key={key++} className="bg-blush mt-6 rounded-[22px] p-6">
          <p className="text-[11px] font-bold tracking-[0.14em] uppercase">Singkatnya</p>
          <p className="mt-2 text-[16px] leading-relaxed">{renderInline(buf.join(" "))}</p>
        </aside>,
      );
      continue;
    }
    const ul = /^[-*]\s+/.test(line);
    const ol = /^\d+\.\s+/.test(line);
    if (ul || ol) {
      const re = ul ? /^[-*]\s+/ : /^\d+\.\s+/;
      const items: string[] = [];
      while (i < lines.length && re.test(lines[i]!)) items.push(lines[i++]!.replace(re, ""));
      const Tag = ul ? "ul" : "ol";
      nodes.push(
        <Tag
          key={key++}
          className={`mt-4 space-y-2 pl-6 text-[16px] leading-relaxed ${ul ? "list-disc" : "list-decimal"}`}
        >
          {items.map((t, n) => (
            <li key={n}>{renderInline(t)}</li>
          ))}
        </Tag>,
      );
      continue;
    }
    const buf: string[] = [];
    while (
      i < lines.length &&
      lines[i]!.trim() &&
      !/^(#{2,3}\s|>\s?|[-*]\s+|\d+\.\s+)/.test(lines[i]!)
    )
      buf.push(lines[i++]!.trim());
    nodes.push(
      <p key={key++} className="mt-4 text-[16px] leading-[1.7]">
        {renderInline(buf.join(" "))}
      </p>,
    );
  }
  return { nodes, toc };
}
