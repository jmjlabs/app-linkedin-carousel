export type CarouselAspect = "4:5" | "1:1";
export type CarouselTheme = "editorial-paper" | "matte-charcoal" | "forest-emerald";
export type SlideKind = "cover" | "content" | "cta";

export interface AuthorBrand {
  name: string;
  handle: string;
  tagline: string;
  showSwipeCue: boolean;
}

export interface CarouselConfig {
  aspect: CarouselAspect;
  theme: CarouselTheme;
  brand: AuthorBrand;
}

export interface CarouselSlide {
  index: number;
  kind: SlideKind;
  eyebrow: string;
  headline: string;
  bullets: string[];
  bodyParagraphs: string[];
  codeSnippet: string | null;
  metricBadge: string | null;
}

export interface VectorTextCmd {
  op: "text";
  x: number;
  yTop: number;
  text: string;
  font: "sans-bold" | "sans-regular" | "mono";
  sizePx: number;
  colorHex: string;
}

export interface VectorRectCmd {
  op: "rect";
  x: number;
  yTop: number;
  width: number;
  height: number;
  fillHex?: string;
  strokeHex?: string;
  lineWidth?: number;
}

export type SlideVectorCmd = VectorTextCmd | VectorRectCmd;

export interface LaidOutSlide {
  slideNumber: number;
  totalSlides: number;
  widthPx: number;
  heightPx: number;
  commands: SlideVectorCmd[];
}
