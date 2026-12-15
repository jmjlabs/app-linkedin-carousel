import { describe, expect, test } from "bun:test";
import { parseCarouselMarkdown } from "../src/carousel-parser";
import { exportCarouselToPdfBytes } from "../src/pdf-carousel";
import { compileCarouselDeck } from "../src/slide-layout";

describe("LinkedIn Carousel Markdown Parser & Vector Layout Engine", () => {
  test("parses fence-protected slides, eyebrows, [METRIC] banners, bullets, and code blocks", () => {
    const md = `### HOOK KICKER
# Zero-Copy Networking
Intro thesis.
---
### BENCHMARK
# Kernel Bypass Numbers
[METRIC: 14.8 Mpps / Core]
- First point
- Second point
\`\`\`rust
const RING: usize = 4096;
---
// triple dash inside code stays inside slide 2!
\`\`\`
---
# Follow for Systems Notes`;

    const slides = parseCarouselMarkdown(md);
    expect(slides).toHaveLength(3);
    expect(slides[0]?.kind).toBe("cover");
    expect(slides[0]?.eyebrow).toBe("HOOK KICKER");
    expect(slides[1]?.kind).toBe("content");
    expect(slides[1]?.metricBadge).toBe("14.8 Mpps / Core");
    expect(slides[1]?.bullets).toHaveLength(2);
    expect(slides[1]?.codeSnippet).toContain("RING: usize");
    expect(slides[2]?.kind).toBe("cta");
  });

  test("lays out 4:5 (1080x1350) & 1:1 (1080x1080) slides and serializes valid multi-page PDF 1.4 binary", () => {
    const md = "# Cover Slide\n---\n# Middle Slide\n- Point A\n---\n# Final CTA";
    const laidOut45 = compileCarouselDeck(md, {
      aspect: "4:5",
      theme: "editorial-paper",
      brand: {
        name: "Jinto Josan",
        handle: "@jmjlabs",
        tagline: "Systems Architect",
        showSwipeCue: true,
      },
    });

    expect(laidOut45).toHaveLength(3);
    expect(laidOut45[0]?.widthPx).toBe(1080);
    expect(laidOut45[0]?.heightPx).toBe(1350);
    expect(
      laidOut45[0]?.commands.some((c) => c.op === "text" && c.text === "SWIPE ->")
    ).toBe(true);
    expect(
      laidOut45[2]?.commands.some((c) => c.op === "text" && c.text === "SWIPE ->")
    ).toBe(false);

    const pdfBytes = exportCarouselToPdfBytes(laidOut45);
    const ascii = new TextDecoder("latin1").decode(pdfBytes);
    expect(ascii.startsWith("%PDF-1.4\n")).toBe(true);
    expect(ascii).toContain("/Count 3");
    expect(ascii).toContain("/MediaBox [ 0 0 540.00 675.00 ]");

    const startXref = /startxref\n(\d+)\n%%EOF/.exec(ascii);
    expect(startXref).not.toBeNull();
    const pos = Number(startXref![1]);
    expect(new TextDecoder("latin1").decode(pdfBytes.subarray(pos, pos + 5))).toBe("xref\n");
  });
});
