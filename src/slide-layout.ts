import { parseCarouselMarkdown } from "./carousel-parser";
import type {
  CarouselConfig,
  CarouselSlide,
  CarouselTheme,
  LaidOutSlide,
  SlideVectorCmd,
} from "./types";

interface ThemePalette {
  bg: string;
  cardBg: string;
  fg: string;
  muted: string;
  accent: string;
  codeBg: string;
  codeFg: string;
}

export const THEME_PALETTES: Record<CarouselTheme, ThemePalette> = {
  "editorial-paper": {
    bg: "#FAF9F6",
    cardBg: "#FFFFFF",
    fg: "#111312",
    muted: "#4A4F4D",
    accent: "#1B634B",
    codeBg: "#111312",
    codeFg: "#FAF9F6",
  },
  "matte-charcoal": {
    bg: "#111312",
    cardBg: "#191C1B",
    fg: "#FAF9F6",
    muted: "#9EA4A1",
    accent: "#56C29C",
    codeBg: "#0B0C0C",
    codeFg: "#56C29C",
  },
  "forest-emerald": {
    bg: "#1B634B",
    cardBg: "#154F3C",
    fg: "#FAF9F6",
    muted: "#CBE8DC",
    accent: "#FAF9F6",
    codeBg: "#111312",
    codeFg: "#56C29C",
  },
};

function estimateWordWidth(word: string, sizePx: number, isMono: boolean): number {
  if (isMono) return word.length * sizePx * 0.6;
  let units = 0;
  for (let i = 0; i < word.length; i++) {
    const ch = word[i]!;
    if ("ilI1.,:;|! ".includes(ch)) units += 0.29;
    else if ("mwMW".includes(ch)) units += 0.82;
    else if (ch >= "A" && ch <= "Z") units += 0.66;
    else units += 0.54;
  }
  return units * sizePx;
}

export function wrapPlainText(
  text: string,
  sizePx: number,
  maxWidthPx: number,
  isMono = false
): string[] {
  const words = text.trim().split(/\s+/).filter((w) => w.length > 0);
  if (words.length === 0) return [];

  const spaceW = isMono ? sizePx * 0.6 : sizePx * 0.28;
  const lines: string[] = [];
  let curr = "";
  let currW = 0;

  for (const w of words) {
    const ww = estimateWordWidth(w, sizePx, isMono);
    if (!curr) {
      curr = w;
      currW = ww;
    } else if (currW + spaceW + ww <= maxWidthPx) {
      curr += " " + w;
      currW += spaceW + ww;
    } else {
      lines.push(curr);
      curr = w;
      currW = ww;
    }
  }
  if (curr) lines.push(curr);
  return lines;
}

export function layoutSingleSlide(
  slide: CarouselSlide,
  totalSlides: number,
  config: CarouselConfig
): LaidOutSlide {
  const widthPx = 1080;
  const heightPx = config.aspect === "4:5" ? 1350 : 1080;
  const pad = 88;
  const contentW = widthPx - pad * 2;
  const palette = THEME_PALETTES[config.theme];
  const cmds: SlideVectorCmd[] = [];

  cmds.push({
    op: "rect",
    x: 0,
    yTop: 0,
    width: widthPx,
    height: heightPx,
    fillHex: palette.bg,
  });

  cmds.push({
    op: "rect",
    x: 36,
    yTop: 36,
    width: widthPx - 72,
    height: heightPx - 72,
    strokeHex: palette.fg,
    lineWidth: 3,
  });

  cmds.push({
    op: "text",
    x: pad,
    yTop: 108,
    text: slide.eyebrow,
    font: "mono",
    sizePx: 24,
    colorHex: palette.accent,
  });

  const counterText = `${String(slide.index + 1).padStart(2, "0")} / ${String(totalSlides).padStart(2, "0")}`;
  cmds.push({
    op: "text",
    x: widthPx - pad - counterText.length * 15,
    yTop: 108,
    text: counterText,
    font: "mono",
    sizePx: 24,
    colorHex: palette.muted,
  });

  cmds.push({
    op: "rect",
    x: pad,
    yTop: 132,
    width: contentW,
    height: 3,
    fillHex: palette.fg,
  });

  let cursorY = slide.kind === "cover" ? 260 : 215;
  const headlineSize = slide.kind === "cover" ? 72 : 54;
  const headlineLines = wrapPlainText(slide.headline, headlineSize, contentW);

  for (const hLine of headlineLines) {
    cmds.push({
      op: "text",
      x: pad,
      yTop: cursorY,
      text: hLine,
      font: "sans-bold",
      sizePx: headlineSize,
      colorHex: palette.fg,
    });
    cursorY += Math.round(headlineSize * 1.24);
  }

  cursorY += 26;

  if (slide.metricBadge) {
    cmds.push({
      op: "rect",
      x: pad,
      yTop: cursorY - 42,
      width: contentW,
      height: 76,
      fillHex: palette.cardBg,
      strokeHex: palette.accent,
      lineWidth: 3,
    });
    cmds.push({
      op: "text",
      x: pad + 26,
      yTop: cursorY + 6,
      text: slide.metricBadge,
      font: "mono",
      sizePx: 30,
      colorHex: palette.accent,
    });
    cursorY += 86;
  }

  const bodySize = 33;
  for (const para of slide.bodyParagraphs) {
    const pLines = wrapPlainText(para, bodySize, contentW);
    for (const pl of pLines) {
      cmds.push({
        op: "text",
        x: pad,
        yTop: cursorY,
        text: pl,
        font: "sans-regular",
        sizePx: bodySize,
        colorHex: palette.fg,
      });
      cursorY += Math.round(bodySize * 1.42);
    }
    cursorY += 20;
  }

  for (let bIdx = 0; bIdx < slide.bullets.length; bIdx++) {
    const bLines = wrapPlainText(slide.bullets[bIdx]!, 32, contentW - 52);
    cmds.push({
      op: "rect",
      x: pad,
      yTop: cursorY - 22,
      width: 18,
      height: 18,
      fillHex: palette.accent,
    });
    for (const bl of bLines) {
      cmds.push({
        op: "text",
        x: pad + 38,
        yTop: cursorY,
        text: bl,
        font: "sans-regular",
        sizePx: 32,
        colorHex: palette.fg,
      });
      cursorY += 45;
    }
    cursorY += 16;
  }

  if (slide.codeSnippet) {
    const rawCodeLines = slide.codeSnippet.split("\n").slice(0, 10);
    const codeBoxH = rawCodeLines.length * 34 + 44;
    cmds.push({
      op: "rect",
      x: pad,
      yTop: cursorY - 24,
      width: contentW,
      height: codeBoxH,
      fillHex: palette.codeBg,
      strokeHex: palette.accent,
      lineWidth: 2,
    });

    let codeY = cursorY + 14;
    for (const cl of rawCodeLines) {
      cmds.push({
        op: "text",
        x: pad + 24,
        yTop: codeY,
        text: cl.slice(0, 52),
        font: "mono",
        sizePx: 24,
        colorHex: palette.codeFg,
      });
      codeY += 34;
    }
  }

  const footerY = heightPx - 110;
  cmds.push({
    op: "rect",
    x: pad,
    yTop: footerY - 36,
    width: contentW,
    height: 2,
    fillHex: palette.muted,
  });

  cmds.push({
    op: "text",
    x: pad,
    yTop: footerY + 6,
    text: `${config.brand.name}  ·  ${config.brand.handle}`,
    font: "sans-bold",
    sizePx: 25,
    colorHex: palette.fg,
  });

  cmds.push({
    op: "text",
    x: pad,
    yTop: footerY + 38,
    text: config.brand.tagline,
    font: "mono",
    sizePx: 20,
    colorHex: palette.muted,
  });

  if (config.brand.showSwipeCue && slide.index < totalSlides - 1) {
    cmds.push({
      op: "text",
      x: widthPx - pad - 135,
      yTop: footerY + 20,
      text: "SWIPE ->",
      font: "mono",
      sizePx: 23,
      colorHex: palette.accent,
    });
  }

  return {
    slideNumber: slide.index + 1,
    totalSlides,
    widthPx,
    heightPx,
    commands: cmds,
  };
}

export function compileCarouselDeck(
  markdown: string,
  config: CarouselConfig
): LaidOutSlide[] {
  const slides = parseCarouselMarkdown(markdown);
  return slides.map((s) => layoutSingleSlide(s, slides.length, config));
}
