import type { LaidOutSlide, SlideVectorCmd } from "./types";

function hexToRgbUnit(hex: string): [number, number, number] {
  const clean = hex.replace(/^#/, "");
  const num = Number.parseInt(clean, 16);
  const r = ((num >> 16) & 0xff) / 255;
  const g = ((num >> 8) & 0xff) / 255;
  const b = (num & 0xff) / 255;
  return [Number(r.toFixed(3)), Number(g.toFixed(3)), Number(b.toFixed(3))];
}

function escapePdfString(raw: string): string {
  const safe = raw
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/—/g, "--")
    .replace(/–|·/g, "-")
    .replace(/[^ -~]/g, " ");

  let out = "";
  for (let i = 0; i < safe.length; i++) {
    const ch = safe[i]!;
    if (ch === "\\" || ch === "(" || ch === ")") out += "\\" + ch;
    else out += ch;
  }
  return `(${out})`;
}

function slideCommandsToPdfStream(
  cmds: ReadonlyArray<SlideVectorCmd>,
  heightPx: number
): string {
  const scale = 0.5;
  const pageH = heightPx * scale;
  const ops: string[] = [];

  for (const cmd of cmds) {
    if (cmd.op === "rect") {
      ops.push("q");
      if (cmd.lineWidth !== undefined) {
        ops.push(`${(cmd.lineWidth * scale).toFixed(2)} w`);
      }
      if (cmd.fillHex) {
        const [r, g, b] = hexToRgbUnit(cmd.fillHex);
        ops.push(`${r} ${g} ${b} rg`);
      }
      if (cmd.strokeHex) {
        const [r, g, b] = hexToRgbUnit(cmd.strokeHex);
        ops.push(`${r} ${g} ${b} RG`);
      }
      const x = (cmd.x * scale).toFixed(2);
      const h = (cmd.height * scale).toFixed(2);
      const yBottom = (pageH - (cmd.yTop + cmd.height) * scale).toFixed(2);
      const w = (cmd.width * scale).toFixed(2);
      const paint = cmd.fillHex && cmd.strokeHex ? "B" : cmd.fillHex ? "f" : "S";
      ops.push(`${x} ${yBottom} ${w} ${h} re ${paint}`, "Q");
    } else if (cmd.op === "text") {
      const [r, g, b] = hexToRgbUnit(cmd.colorHex);
      const fontKey =
        cmd.font === "sans-bold" ? "F2" : cmd.font === "mono" ? "F3" : "F1";
      const sizePt = (cmd.sizePx * scale).toFixed(2);
      const x = (cmd.x * scale).toFixed(2);
      const yBottom = (pageH - cmd.yTop * scale).toFixed(2);
      ops.push(
        "BT",
        `${r} ${g} ${b} rg`,
        `/${fontKey} ${sizePt} Tf`,
        `1 0 0 1 ${x} ${yBottom} Tm`,
        `${escapePdfString(cmd.text)} Tj`,
        "ET"
      );
    }
  }

  return ops.join("\n");
}

export function exportCarouselToPdfBytes(slides: ReadonlyArray<LaidOutSlide>): Uint8Array {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let offset = 0;

  const write = (str: string): void => {
    const b = encoder.encode(str);
    chunks.push(b);
    offset += b.byteLength;
  };

  const totalObjs = 5 + slides.length * 2;
  const objOffsets = new Array<number>(totalObjs + 1).fill(0);

  const emitObj = (id: number, body: string): void => {
    objOffsets[id] = offset;
    write(`${id} 0 obj\n${body}\nendobj\n`);
  };

  write("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  emitObj(1, "<< /Type /Catalog /Pages 2 0 R >>");

  const kids = slides.map((_, idx) => `${6 + idx * 2} 0 R`).join(" ");
  emitObj(2, `<< /Type /Pages /Kids [ ${kids} ] /Count ${slides.length} >>`);
  emitObj(3, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  emitObj(4, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  emitObj(5, "<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>");

  slides.forEach((s, idx) => {
    const pageId = 6 + idx * 2;
    const streamId = pageId + 1;
    const wPt = (s.widthPx * 0.5).toFixed(2);
    const hPt = (s.heightPx * 0.5).toFixed(2);

    emitObj(
      pageId,
      `<< /Type /Page /Parent 2 0 R /MediaBox [ 0 0 ${wPt} ${hPt} ] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ${streamId} 0 R >>`
    );

    const streamStr = slideCommandsToPdfStream(s.commands, s.heightPx);
    const len = encoder.encode(streamStr).byteLength;
    objOffsets[streamId] = offset;
    write(`${streamId} 0 obj\n<< /Length ${len} >>\nstream\n${streamStr}\nendstream\nendobj\n`);
  });

  const xrefPos = offset;
  write(`xref\n0 ${totalObjs + 1}\n0000000000 65535 f \n`);
  for (let id = 1; id <= totalObjs; id++) {
    write(`${String(objOffsets[id]!).padStart(10, "0")} 00000 n \n`);
  }
  write(`trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`);

  const out = new Uint8Array(offset);
  let ptr = 0;
  for (const c of chunks) {
    out.set(c, ptr);
    ptr += c.byteLength;
  }
  return out;
}
