# app-linkedin-carousel

Markdown-to-LinkedIn Document Carousel compiler and vector PDF/PNG slide studio built with strict TypeScript and Bun, transforming plain Markdown field notes into `1080x1350` (`4:5` Portrait) or `1080x1080` (`1:1` Square) editorial slides and exporting native multi-page **ISO 32000-1 PDF 1.4** documents ready for direct LinkedIn carousel upload.

Live Demo: `https://jmjlabs.github.io/app-linkedin-carousel/`

---

## System Intention & Functional Specification

The engineering goal of `app-linkedin-carousel` is to let engineers author technical carousels in version-controlled Markdown and export crisp vector PDFs without Figma or raster screenshot blur:

1. **Carousel-Specific Markdown DSL (`src/carousel-parser.ts`):** Splits slides fence-safely on `---`, classifying slides into `cover`, `content`, and `cta` roles while extracting `### Eyebrow` kickers, `# Headline` hooks, `[METRIC: ...]` KPI banners, scannable bullets, and syntax-boxed code snippets.
2. **Dual LinkedIn Feed Geometries & Zero-Gradient Editorial Palettes (`src/slide-layout.ts`):** Lays out word-wrapped vector primitives across `1080x1350` (`4:5` mobile feed optimal) and `1080x1080` (`1:1` square) viewports in three brand palettes (`editorial-paper`, `matte-charcoal`, `forest-emerald`), stamping `01 / N` counters, author identity footers, and automatic `SWIPE ->` cues (omitted automatically on the final CTA slide).
3. **Shared Vector Intermediate Representation (`SlideVectorCmd[]`) for Canvas & Native PDF 1.4 (`src/pdf-carousel.ts`):** Drives both the live HTML5 Canvas 2D preview (`.png` export) and a zero-dependency binary PDF 1.4 serializer (`540x675 pt` vector pages with exact byte-offset `xref` tables) from a single positioned command list.

---

## Architecture & Data Flow

```text
+-------------------------------------------------------------------------+
|     Carousel Markdown (---, ### Eyebrow, # Hook, [METRIC: ...], ```)    |
+------------------------------------+------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|              1. Carousel Parser (src/carousel-parser.ts)                |
|  - Fence-safe '---' partitioner & Cover / Content / CTA role classifier |
+------------------------------------+------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|              2. Vector Slide Typesetter (src/slide-layout.ts)           |
|  - 1080x1350 (4:5) & 1080x1080 (1:1) proportional word wrapper          |
|  - Emits positioned SlideVectorCmd[] (rect + text + footer + swipe cue) |
+-------------------+---------------------------------+-------------------+
                    |                                 |
                    v                                 v
     +------------------------------+   +------------------------------+
     | 3a. Native PDF 1.4 Writer    |   | 3b. HiDPI Canvas 2D Preview  |
     | - Multi-page vector stream   |   | - Instant live slide studio  |
     | - Ready for LinkedIn upload  |   | - Single-slide .png exporter |
     +------------------------------+   +------------------------------+
```

---

## Module Responsibilities

| Module | Path | Responsibility |
| :--- | :--- | :--- |
| **Types & Contracts** | `src/types.ts` | `CarouselAspect`, `CarouselTheme`, `CarouselSlide`, `SlideVectorCmd`, and `LaidOutSlide`. |
| **Carousel Parser** | `src/carousel-parser.ts` | Fence-aware `---` splitter and `[METRIC: ...]` / eyebrow / code / bullet extractor. |
| **Slide Layout Engine** | `src/slide-layout.ts` | Proportional text wrapper, `1080x1350` / `1080x1080` coordinate typesetter, and brand footer stamper. |
| **Vector PDF Exporter** | `src/pdf-carousel.ts` | Multi-page ISO 32000 PDF 1.4 binary compiler (`0.5x` point scaling + exact 20-byte `xref` table). |
| **Studio UI** | `src/main.ts`, `public/*` | Split-pane live Markdown editor, author brand bar, Canvas 2D slide switcher, and `.pdf` / `.png` downloaders. |

---

## Design Decisions & Trade-offs

1. **Vector PDF 1.4 Text/Rect Streams vs. Rasterized Canvas-to-JPEG PDF Wrapping**
   - *Decision:* Lower `SlideVectorCmd[]` directly into native PDF vector `re` and `BT..ET` text operators rather than embedding 10 rasterized PNG screenshots inside a PDF wrapper.
   - *Trade-off:* Rasterized 10-slide image PDFs bloat to `8–15 MB` and suffer compression artifacts when LinkedIn transcodes document carousels; native vector PDF streams stay `< 15 KB` and rasterize at maximum sharpness on LinkedIn's servers.
2. **Suppressing `SWIPE ->` Indicator on Final Slide (`slide.index < totalSlides - 1`)**
   - *Decision:* Omit the bottom-right `SWIPE ->` affordance automatically on the final `cta` slide.
   - *Trade-off:* Prevents dead-end swipe prompts on the closing call-to-action card without requiring manual per-slide flags.

---

## Time & Space Complexity

| Operation | Time Complexity | Space Complexity | Notes |
| :--- | :---: | :---: | :--- |
| Markdown Deck Parse | $O(N)$ | $O(N)$ | Single pass over $N$ Markdown characters. |
| Vector Layout (`S` slides) | $O(W)$ | $O(S + W)$ | Wraps $W$ total words across $S$ fixed-dimension slides. |
| PDF 1.4 Binary Export | $O(S + C)$ | $O(B_{	ext{pdf}})$ | Serializes $C$ vector commands across $S$ pages. |

---

## Edge Cases Handled

- **Triple-Dash YAML/SQL Dividers Inside Code Snippets:** Toggling `inFence` on ```` ``` ```` lines keeps embedded `---` lines intact inside technical code boxes.
- **Slide Deletion Clamping During Live Editing:** Deleting trailing `---` delimiters clamps `activeIdx` cleanly to `compiledSlides.length - 1` so the preview canvas never indexes out of bounds.
- **WinAnsi Non-ASCII Punctuation in PDF Streams:** Smart quotes, em-dashes, and middle-dots (`·`) in author handles/taglines are normalized cleanly before emitting PDF literal strings.

---

## Usage & Verification Commands

```bash
# Install dependencies
bun install

# Typecheck & lint strict TypeScript
make lint

# Run parser, 4:5 layout, swipe-cue boundary, and PDF 1.4 xref tests
make test

# Build production static bundle into ./dist
make build

# Preview carousel studio locally
make serve
```

---

## Key Engineering Learnings

- **`1080 px` Logical Space $	o$ `540 pt` PDF Space (`0.5x` Scale):** Authoring layout math in familiar `1080x1350` social pixel dimensions and applying a uniform `0.5` factor (`540x675 pt`, exact `7.5 x 9.375 in` at `72 pt/in`) produces crisp desktop/mobile PDF page dimensions while preserving 1:1 Canvas preview coordinates.

---

## License

MIT License © 2026 Jinto Josan / jmjlabs
