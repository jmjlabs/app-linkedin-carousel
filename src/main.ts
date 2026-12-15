import { exportCarouselToPdfBytes } from "./pdf-carousel";
import { compileCarouselDeck } from "./slide-layout";
import type { CarouselAspect, CarouselConfig, CarouselTheme, LaidOutSlide } from "./types";

const STARTER_CAROUSEL_MD = `### SYSTEMS ARCHITECTURE FIELD NOTE
# Why Single-Node SQLite WAL Beats Microservices for 90% of Workloads

Stop paying distributed network serialization tax before your dataset outgrows a single NVMe drive.

---
### LATENCY REALITY CHECK
# In-Process B-Tree Reads vs. RPC Hops

[METRIC: 0.02 ms Local Read vs. 4.80 ms p99 Service Mesh Hop]

- Zero TCP/TLS handshake or JSON marshaling overhead
- Readers proceed concurrently alongside an active WAL writer
- Atomic multi-table ACID transactions without two-phase commit

---
### IMPLEMENTATION BLUEPRINT
# Pragmatic Production Configuration

\`\`\`sql
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA busy_timeout = 5000;
PRAGMA foreign_keys = ON;
\`\`\`

Pair SQLite WAL with automated Litestream / S3 snapshot replication for point-in-time disaster recovery.

---
### ARCHITECTURAL SUMMARY
# Start Monolithic. Measure Bottlenecks. Partition Late.

1. Keep domain state machines pure and deterministic.
2. Benchmark actual disk & memory headroom before sharding.
3. Extract network boundaries only when team or I/O isolation demands it.
`;

function renderSlideToCanvas(canvas: HTMLCanvasElement, slide: LaidOutSlide): void {
  canvas.width = slide.widthPx;
  canvas.height = slide.heightPx;
  const ctx = canvas.getContext("2d")!;

  for (const cmd of slide.commands) {
    if (cmd.op === "rect") {
      if (cmd.fillHex) {
        ctx.fillStyle = cmd.fillHex;
        ctx.fillRect(cmd.x, cmd.yTop, cmd.width, cmd.height);
      }
      if (cmd.strokeHex) {
        ctx.strokeStyle = cmd.strokeHex;
        ctx.lineWidth = cmd.lineWidth ?? 2;
        ctx.strokeRect(cmd.x, cmd.yTop, cmd.width, cmd.height);
      }
    } else if (cmd.op === "text") {
      ctx.fillStyle = cmd.colorHex;
      if (cmd.font === "sans-bold") {
        ctx.font = `800 ${cmd.sizePx}px "Inter", -apple-system, BlinkMacSystemFont, sans-serif`;
      } else if (cmd.font === "mono") {
        ctx.font = `600 ${cmd.sizePx}px ui-monospace, "SFMono-Regular", Menlo, monospace`;
      } else {
        ctx.font = `400 ${cmd.sizePx}px "Inter", -apple-system, BlinkMacSystemFont, sans-serif`;
      }
      ctx.fillText(cmd.text, cmd.x, cmd.yTop);
    }
  }
}

function bootstrap(): void {
  const mdArea = document.getElementById("carousel-md") as HTMLTextAreaElement | null;
  const aspectSelect = document.getElementById("aspect-select") as HTMLSelectElement | null;
  const themeSelect = document.getElementById("theme-select") as HTMLSelectElement | null;
  const nameInput = document.getElementById("author-name") as HTMLInputElement | null;
  const handleInput = document.getElementById("author-handle") as HTMLInputElement | null;
  const taglineInput = document.getElementById("author-tagline") as HTMLInputElement | null;

  const canvas = document.getElementById("slide-canvas") as HTMLCanvasElement | null;
  const countBadge = document.getElementById("slide-count-badge");
  const activeLabel = document.getElementById("active-slide-label");
  const prevBtn = document.getElementById("prev-slide-btn");
  const nextBtn = document.getElementById("next-slide-btn");
  const exportPngBtn = document.getElementById("export-png-btn");
  const exportPdfBtn = document.getElementById("export-pdf-btn");

  if (!mdArea || !canvas) throw new Error("Missing carousel studio DOM elements");
  mdArea.value = STARTER_CAROUSEL_MD;

  let activeIdx = 0;
  let compiledSlides: LaidOutSlide[] = [];

  const getConfig = (): CarouselConfig => ({
    aspect: (aspectSelect?.value ?? "4:5") as CarouselAspect,
    theme: (themeSelect?.value ?? "editorial-paper") as CarouselTheme,
    brand: {
      name: nameInput?.value.trim() || "Jinto Josan",
      handle: handleInput?.value.trim() || "@jmjlabs",
      tagline: taglineInput?.value.trim() || "Solution Architect",
      showSwipeCue: true,
    },
  });

  const rebuild = (): void => {
    compiledSlides = compileCarouselDeck(mdArea.value, getConfig());
    activeIdx = Math.max(0, Math.min(compiledSlides.length - 1, activeIdx));
    const curr = compiledSlides[activeIdx];
    if (curr) {
      renderSlideToCanvas(canvas, curr);
    }
    if (countBadge) countBadge.textContent = `${compiledSlides.length} slides`;
    if (activeLabel) activeLabel.textContent = `${activeIdx + 1} / ${compiledSlides.length}`;
  };

  mdArea.addEventListener("input", rebuild);
  aspectSelect?.addEventListener("change", rebuild);
  themeSelect?.addEventListener("change", rebuild);
  nameInput?.addEventListener("input", rebuild);
  handleInput?.addEventListener("input", rebuild);
  taglineInput?.addEventListener("input", rebuild);

  prevBtn?.addEventListener("click", () => {
    if (activeIdx > 0) {
      activeIdx -= 1;
      rebuild();
    }
  });

  nextBtn?.addEventListener("click", () => {
    if (activeIdx < compiledSlides.length - 1) {
      activeIdx += 1;
      rebuild();
    }
  });

  exportPngBtn?.addEventListener("click", () => {
    rebuild();
    const a = document.createElement("a");
    a.download = `carousel-slide-${String(activeIdx + 1).padStart(2, "0")}.png`;
    a.href = canvas.toDataURL("image/png");
    a.click();
  });

  exportPdfBtn?.addEventListener("click", () => {
    rebuild();
    const pdfBytes = exportCarouselToPdfBytes(compiledSlides);
    const a = document.createElement("a");
    a.download = `linkedin-carousel-${Date.now()}.pdf`;
    a.href = URL.createObjectURL(new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" }));
    a.click();
  });

  rebuild();
}

if (typeof window !== "undefined" && typeof document !== "undefined") {
  bootstrap();
}
