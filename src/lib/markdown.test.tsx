import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { renderMarkdown } from "./markdown";

const html = (md: string) => renderToStaticMarkup(<>{renderMarkdown(md).nodes}</>);

describe("renderMarkdown", () => {
  it("builds a table of contents from h2 headings with unique ids", () => {
    const { toc } = renderMarkdown("## Cara pesan\n\nisi\n\n## Cara pesan\n\n### Detail");
    expect(toc.map((t) => t.id)).toEqual(["cara-pesan", "cara-pesan-2"]);
  });

  it("renders lists, bold, italic and the summary box", () => {
    const out = html("- satu\n- **dua**\n\n1. a\n2. b\n\n> ringkas *saja*");
    expect(out).toContain("<ul");
    expect(out).toContain("<strong>dua</strong>");
    expect(out).toContain("<ol");
    expect(out).toContain("Singkatnya");
    expect(out).toContain("<em>saja</em>");
  });

  it("never emits raw html or unsafe links", () => {
    const out = html("<script>alert(1)</script>\n\n[klik](javascript:alert(1)) [ok](/katalog)");
    expect(out).not.toContain("<script");
    expect(out).toContain("&lt;script&gt;");
    expect(out).not.toContain("javascript:");
    expect(out).toContain('href="/katalog"');
  });

  it("opens external links safely", () => {
    const out = html("[wa](https://wa.me/6281)");
    expect(out).toContain('rel="noopener noreferrer"');
    expect(out).toContain('target="_blank"');
  });
});
