import type { CarouselSlide, SlideKind } from "./types";

export function parseCarouselMarkdown(source: string): CarouselSlide[] {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const rawChunks: string[][] = [];
  let curr: string[] = [];
  let inFence = false;

  for (const line of lines) {
    if (line.trimStart().startsWith("```")) {
      inFence = !inFence;
      curr.push(line);
      continue;
    }
    if (!inFence && /^---+$/.test(line.trim())) {
      if (curr.some((l) => l.trim().length > 0)) {
        rawChunks.push(curr);
      }
      curr = [];
      continue;
    }
    curr.push(line);
  }
  if (curr.some((l) => l.trim().length > 0) || rawChunks.length === 0) {
    rawChunks.push(curr);
  }

  return rawChunks.map((chunkLines, index) => {
    const isFirst = index === 0;
    const isLast = index === rawChunks.length - 1 && rawChunks.length > 1;
    const kind: SlideKind = isFirst ? "cover" : isLast ? "cta" : "content";

    let eyebrow = isFirst ? "FIELD ARCHITECTURE NOTE" : `PART ${String(index).padStart(2, "0")}`;
    let headline = "";
    const bullets: string[] = [];
    const bodyParagraphs: string[] = [];
    const codeLines: string[] = [];
    let metricBadge: string | null = null;
    let readingCode = false;

    for (const raw of chunkLines) {
      const trimmed = raw.trim();
      if (trimmed.startsWith("```")) {
        readingCode = !readingCode;
        continue;
      }
      if (readingCode) {
        codeLines.push(raw);
        continue;
      }
      if (!trimmed) continue;

      const metricMatch = /^\[METRIC:\s*(.+?)\]$/i.exec(trimmed);
      if (metricMatch) {
        metricBadge = metricMatch[1]!.trim();
        continue;
      }

      if (trimmed.startsWith("### ")) {
        eyebrow = trimmed.slice(4).trim().toUpperCase();
        continue;
      }

      if (trimmed.startsWith("# ") || trimmed.startsWith("## ")) {
        const txt = trimmed.replace(/^#{1,2}\s+/, "").trim();
        if (!headline) headline = txt;
        else bodyParagraphs.push(txt);
        continue;
      }

      if (/^[-*]\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
        bullets.push(trimmed.replace(/^(?:[-*]|\d+\.)\s+/, "").trim());
        continue;
      }

      bodyParagraphs.push(trimmed);
    }

    if (!headline) {
      headline = bodyParagraphs.shift() ?? `Slide ${index + 1}`;
    }

    return {
      index,
      kind,
      eyebrow,
      headline,
      bullets,
      bodyParagraphs,
      codeSnippet: codeLines.length > 0 ? codeLines.join("\n") : null,
      metricBadge,
    };
  });
}
