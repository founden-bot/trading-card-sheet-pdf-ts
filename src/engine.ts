/**
 * Pure TypeScript 1:1 Physical-Millimeter Custom Trading Card, Photocard & RPG Hero Card
 * Print-and-Play PDF Engine (100% browser-side, zero uploads, zero external PDF dependencies).
 *
 * Exact physical card formats:
 *  - poker      63.5 x 88.9 mm (2.5 x 3.5 in) : Standard TCG / MTG / Pokemon / One Piece / D&D RPG (9-up A4/Letter)
 *  - photocard  55.0 x 85.0 mm                : K-Pop / Anime Photocard / 포토카드 / 小卡 / トレカ (9-up A4/Letter)
 *  - mini       59.0 x 86.0 mm                : Japanese Mini TCG / Yu-Gi-Oh! / Vanguard (9-up A4/Letter)
 *  - tarot      70.0 x 120.0 mm               : Tarot / RPG Boss / Oracle Card (4-up A4/Letter)
 *
 * Outputs:
 *  - Exact 1:1 physical-millimeter A4 or US Letter Print-and-Play PDF (9-up or 4-up) with hairline corner crop marks,
 *    optional cut border, and a 50 mm physical scale calibration bar
 *  - Full ZIP: 1:1 Print-and-Play PDF + 300 DPI individual trim PNGs + 300 DPI +3 mm full-bleed PNGs for print shops
 *    (MakePlayingCards, DriveThruCards, PixivFACTORY, Snaps)
 */

import { strToU8, zipSync } from "fflate";

export type CardSizeId = "poker" | "photocard" | "mini" | "tarot";
export type CardThemeId = "fantasy" | "arcane" | "photocard" | "cyber" | "clean";
export type CardPaperSize = "a4" | "letter";
export type CardFraming = "upper" | "full" | "closeup";

export interface CardSizeSpec {
  id: CardSizeId;
  wMm: number;
  hMm: number;
  bleedMm: number;
  cornerMm: number;
  label: string;
}

export const CARD_SIZES: Record<CardSizeId, CardSizeSpec> = {
  poker: { id: "poker", wMm: 63.5, hMm: 88.9, bleedMm: 3, cornerMm: 3, label: "63.5 x 88.9 mm (TCG / Poker)" },
  photocard: { id: "photocard", wMm: 55, hMm: 85, bleedMm: 3, cornerMm: 3, label: "55 x 85 mm (Photocard)" },
  mini: { id: "mini", wMm: 59, hMm: 86, bleedMm: 3, cornerMm: 2.5, label: "59 x 86 mm (Mini TCG)" },
  tarot: { id: "tarot", wMm: 70, hMm: 120, bleedMm: 3, cornerMm: 3.5, label: "70 x 120 mm (Tarot / Boss)" },
};

export interface CardConfig {
  size: CardSizeId;
  theme: CardThemeId;
  paper: CardPaperSize;
  framing: CardFraming;
  title: string;
  subtitle: string;
  stat1: string;
  stat2: string;
  stat3: string;
  flavor: string;
  copies: number; // 1..18 for single-image PnP sheet
  holoPreview: boolean;
  showCropMarks: boolean;
  removeBg: boolean;
}

export const DEFAULT_CARD_CONFIG: CardConfig = {
  size: "poker",
  theme: "fantasy",
  paper: "a4",
  framing: "upper",
  title: "Lantern Mage",
  subtitle: "SSR · Arcane Ally",
  stat1: "ATK 7",
  stat2: "DEF 5",
  stat3: "HP 14",
  flavor: "Illuminates hidden paths and shields party members (+2 DEF).",
  copies: 9,
  holoPreview: true,
  showCropMarks: true,
  removeBg: false,
};

interface ThemePalette {
  outer: string;
  border: string;
  inner: string;
  artBgTop: string;
  artBgBot: string;
  ink: string;
  muted: string;
  pillBg: string;
  pillInk: string;
  boxBg: string;
  fullBleedArt?: boolean;
}

const THEMES: Record<CardThemeId, ThemePalette> = {
  fantasy: {
    outer: "#f4ebd6",
    border: "#b0863a",
    inner: "#fdf9f0",
    artBgTop: "#e6eef9",
    artBgBot: "#f6efe2",
    ink: "#221c16",
    muted: "#6e5c42",
    pillBg: "#b0863a",
    pillInk: "#ffffff",
    boxBg: "#f5eedc",
  },
  arcane: {
    outer: "#141826",
    border: "#d4af37",
    inner: "#1e2338",
    artBgTop: "#2b3556",
    artBgBot: "#171c2e",
    ink: "#f8f5ec",
    muted: "#c3bca5",
    pillBg: "#d4af37",
    pillInk: "#141826",
    boxBg: "#171c2d",
  },
  photocard: {
    outer: "#ffffff",
    border: "#e4dcf0",
    inner: "#f8f4fe",
    artBgTop: "#efe9fb",
    artBgBot: "#fbf7ff",
    ink: "#1c1926",
    muted: "#6e6684",
    pillBg: "#1c1926",
    pillInk: "#ffffff",
    boxBg: "#ffffff",
    fullBleedArt: true,
  },
  cyber: {
    outer: "#0f172a",
    border: "#38bdf8",
    inner: "#162038",
    artBgTop: "#1e3a5f",
    artBgBot: "#0f172a",
    ink: "#f1f5f9",
    muted: "#94a3b8",
    pillBg: "#38bdf8",
    pillInk: "#0f172a",
    boxBg: "#0d1424",
  },
  clean: {
    outer: "#ffffff",
    border: "#27272a",
    inner: "#ffffff",
    artBgTop: "#f4f4f5",
    artBgBot: "#ffffff",
    ink: "#18181b",
    muted: "#52525b",
    pillBg: "#18181b",
    pillInk: "#ffffff",
    boxBg: "#fafafa",
  },
};

const PT_PER_MM = 72 / 25.4;

function stripSolidBg(src: HTMLCanvasElement): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const ctx = out.getContext("2d");
  if (!ctx) return src;
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;

  const corners = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + (w - 1)) * 4];
  let r0 = 0, g0 = 0, b0 = 0, count = 0;
  for (const idx of corners) {
    if (d[idx + 3] > 200) {
      r0 += d[idx];
      g0 += d[idx + 1];
      b0 += d[idx + 2];
      count++;
    }
  }
  if (count === 0) return out;
  r0 /= count;
  g0 /= count;
  b0 /= count;

  const visited = new Uint8Array(w * h);
  const stack: number[] = [0, w - 1, (h - 1) * w, h * w - 1];
  const tolSq = 36 * 36 * 3;
  while (stack.length > 0) {
    const pos = stack.pop()!;
    if (visited[pos]) continue;
    visited[pos] = 1;
    const o = pos * 4;
    if (d[o + 3] < 20) continue;
    const dr = d[o] - r0;
    const dg = d[o + 1] - g0;
    const db = d[o + 2] - b0;
    if (dr * dr + dg * dg + db * db > tolSq) continue;
    d[o + 3] = 0;
    const x = pos % w;
    const y = (pos - x) / w;
    if (x > 0 && !visited[pos - 1]) stack.push(pos - 1);
    if (x + 1 < w && !visited[pos + 1]) stack.push(pos + 1);
    if (y > 0 && !visited[pos - w]) stack.push(pos - w);
    if (y + 1 < h && !visited[pos + w]) stack.push(pos + w);
  }
  ctx.putImageData(img, 0, 0);
  return out;
}

function findAlphaBounds(canvas: HTMLCanvasElement): { x: number; y: number; w: number; h: number } {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { x: 0, y: 0, w, h };
  const d = ctx.getImageData(0, 0, w, h).data;
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    const row = y * w * 4;
    for (let x = 0; x < w; x++) {
      if (d[row + x * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return { x: 0, y: 0, w, h };
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

function roundedRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines: number): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const words = clean.split(/\s+/);
  // Handle CJK strings without spaces gracefully
  const units = words.length === 1 && /[\u3040-\u9FFF\uAC00-\uD7AF]/.test(clean) ? Array.from(clean) : words;
  const joiner = units === words ? " " : "";
  const lines: string[] = [];
  let line = "";
  for (const unit of units) {
    const candidate = line ? `${line}${joiner}${unit}` : unit;
    if (ctx.measureText(candidate).width <= maxW) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = unit;
      if (lines.length >= maxLines) break;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

/**
 * Render one custom trading card / photocard / RPG hero card.
 * - `mode === "mockup"`: rounded physical card corners with optional holographic foil diagonal sheen.
 * - `mode === "trim"`: square-corner exact trim canvas (for Print-and-Play PDF sheet).
 * - `mode === "bleed"`: includes +3 mm print-shop bleed around all 4 sides (MakePlayingCards / PixivFACTORY / Snaps).
 */
export function renderCardCanvas(
  source: HTMLCanvasElement,
  config: CardConfig,
  dpi = 150,
  mode: "mockup" | "trim" | "bleed" = "mockup",
  cardIndexLabel?: string,
): HTMLCanvasElement {
  const spec = CARD_SIZES[config.size];
  const pal = THEMES[config.theme];
  const bleedMm = mode === "bleed" ? spec.bleedMm : 0;
  const totalWmm = spec.wMm + bleedMm * 2;
  const totalHmm = spec.hMm + bleedMm * 2;

  const pxPerMm = dpi / 25.4;
  const W = Math.round(totalWmm * pxPerMm);
  const H = Math.round(totalHmm * pxPerMm);
  const bPx = Math.round(bleedMm * pxPerMm);
  const trimW = W - bPx * 2;
  const trimH = H - bPx * 2;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");

  const prepared = config.removeBg ? stripSolidBg(source) : source;
  const bounds = findAlphaBounds(prepared);

  ctx.save();
  if (mode === "mockup") {
    roundedRectPath(ctx, 0, 0, W, H, spec.cornerMm * pxPerMm);
    ctx.clip();
  }

  // Outer card background (extends across +3 mm bleed when mode === "bleed")
  ctx.fillStyle = pal.outer;
  ctx.fillRect(0, 0, W, H);

  // Translate into exact trim coordinate box
  ctx.translate(bPx, bPx);

  const pad = trimW * 0.045;
  const innerR = Math.max(4, spec.cornerMm * 0.65 * pxPerMm);

  // Outer trim frame line (on mockup/trim)
  if (mode === "mockup") {
    roundedRectPath(ctx, 1, 1, trimW - 2, trimH - 2, spec.cornerMm * pxPerMm);
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = Math.max(2, trimW * 0.015);
    ctx.stroke();
  }

  // Inner card panel
  roundedRectPath(ctx, pad, pad, trimW - pad * 2, trimH - pad * 2, innerR);
  ctx.fillStyle = pal.inner;
  ctx.fill();
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = Math.max(1.2, trimW * 0.008);
  ctx.stroke();

  const fontStack = "system-ui, -apple-system, 'Segoe UI', 'Hiragino Sans', 'Malgun Gothic', 'Noto Sans TC', sans-serif";
  const stats = [config.stat1, config.stat2, config.stat3].map((s) => s.trim()).filter(Boolean);
  const hasStats = stats.length > 0;
  const hasFlavor = config.flavor.trim().length > 0;

  // Source crop box based on framing
  const frac = config.framing === "closeup" ? 0.48 : config.framing === "upper" ? 0.74 : 1.0;
  const cropH = bounds.h * frac;
  const cropW = Math.min(bounds.w, cropH * 0.95);
  const sx = bounds.x + (bounds.w - cropW) / 2;
  const sy = Math.max(0, bounds.y - bounds.h * 0.02);

  if (pal.fullBleedArt) {
    // K-Pop / Anime Glossy Photocard layout
    const footerH = trimH * (hasStats ? 0.21 : 0.16);
    const artX = pad * 1.35;
    const artY = pad * 1.35;
    const artW = trimW - artX * 2;
    const artH = trimH - artY - footerH - pad * 0.8;

    ctx.save();
    roundedRectPath(ctx, artX, artY, artW, artH, innerR * 0.85);
    const grad = ctx.createLinearGradient(0, artY, 0, artY + artH);
    grad.addColorStop(0, pal.artBgTop);
    grad.addColorStop(1, pal.artBgBot);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.clip();

    const scale = Math.min((artW * 0.96) / cropW, (artH * 0.98) / cropH);
    const dw = cropW * scale;
    const dh = cropH * scale;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(prepared, sx, sy, cropW, cropH, artX + (artW - dw) / 2, artY + artH - dh, dw, dh);
    ctx.restore();

    // Clean photocard caption & serial number footer
    const titleSize = Math.round(trimW * 0.068);
    const subSize = Math.round(trimW * 0.04);
    const footY = artY + artH + trimH * 0.055;
    ctx.fillStyle = pal.ink;
    ctx.font = `700 ${titleSize}px ${fontStack}`;
    ctx.fillText((config.title || "Character").slice(0, 24), artX + trimW * 0.015, footY, artW);

    const subText = [config.subtitle.trim(), cardIndexLabel].filter(Boolean).join(" · ");
    if (subText) {
      ctx.fillStyle = pal.muted;
      ctx.font = `500 ${subSize}px ${fontStack}`;
      ctx.fillText(subText.slice(0, 34), artX + trimW * 0.015, footY + titleSize * 0.92, artW);
    }

    if (hasStats) {
      const pillSize = Math.round(trimW * 0.036);
      ctx.font = `700 ${pillSize}px ${fontStack}`;
      let px = artX + trimW * 0.015;
      const py = footY + titleSize * 1.2;
      const ph = pillSize * 1.65;
      for (const st of stats) {
        const pw = ctx.measureText(st).width + pillSize * 1.1;
        if (px + pw > artX + artW) break;
        roundedRectPath(ctx, px, py, pw, ph, ph / 2);
        ctx.fillStyle = pal.pillBg;
        ctx.fill();
        ctx.fillStyle = pal.pillInk;
        ctx.fillText(st, px + pillSize * 0.55, py + ph * 0.7);
        px += pw + trimW * 0.02;
      }
    }
  } else {
    // Classic TCG / RPG / Cyber / Clean Tabletop Card layout
    const contentX = pad * 1.65;
    const contentW = trimW - contentX * 2;
    const titleSize = Math.round(trimW * 0.064);
    const subSize = Math.round(trimW * 0.038);

    // Header title + subtitle/rarity
    ctx.fillStyle = pal.ink;
    ctx.font = `700 ${titleSize}px ${fontStack}`;
    ctx.fillText((config.title || "Character").slice(0, 22), contentX, pad + titleSize * 1.25, contentW);

    const subLine = [config.subtitle.trim(), cardIndexLabel].filter(Boolean).join(" · ");
    if (subLine) {
      ctx.fillStyle = pal.muted;
      ctx.font = `500 ${subSize}px ${fontStack}`;
      ctx.fillText(subLine.slice(0, 34), contentX, pad + titleSize * 1.98, contentW);
    }

    // Art window
    const artY = pad + titleSize * 2.35;
    const footerReserve = (hasStats ? trimH * 0.085 : 0) + (hasFlavor ? trimH * 0.175 : trimH * 0.04);
    const artH = Math.max(trimH * 0.36, trimH - artY - footerReserve - pad * 1.35);

    ctx.save();
    roundedRectPath(ctx, contentX, artY, contentW, artH, innerR * 0.7);
    const grad = ctx.createLinearGradient(0, artY, 0, artY + artH);
    grad.addColorStop(0, pal.artBgTop);
    grad.addColorStop(1, pal.artBgBot);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.clip();

    const scale = Math.min((contentW * 0.94) / cropW, (artH * 0.96) / cropH);
    const dw = cropW * scale;
    const dh = cropH * scale;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(prepared, sx, sy, cropW, cropH, contentX + (contentW - dw) / 2, artY + artH - dh, dw, dh);
    ctx.restore();

    roundedRectPath(ctx, contentX, artY, contentW, artH, innerR * 0.7);
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = Math.max(1, trimW * 0.006);
    ctx.stroke();

    let cursorY = artY + artH + trimH * 0.022;

    // Optional stat pills
    if (hasStats) {
      const pillSize = Math.round(trimW * 0.038);
      ctx.font = `700 ${pillSize}px ${fontStack}`;
      let px = contentX;
      const ph = pillSize * 1.75;
      for (const st of stats) {
        const pw = ctx.measureText(st).width + pillSize * 1.15;
        if (px + pw > contentX + contentW + 2) break;
        roundedRectPath(ctx, px, cursorY, pw, ph, ph / 2);
        ctx.fillStyle = pal.pillBg;
        ctx.fill();
        ctx.fillStyle = pal.pillInk;
        ctx.fillText(st, px + pillSize * 0.58, cursorY + ph * 0.71);
        px += pw + trimW * 0.022;
      }
      cursorY += ph + trimH * 0.02;
    }

    // Optional flavor / ability box
    if (hasFlavor) {
      const boxH = Math.max(trimH * 0.11, trimH - cursorY - pad * 1.45);
      roundedRectPath(ctx, contentX, cursorY, contentW, boxH, innerR * 0.55);
      ctx.fillStyle = pal.boxBg;
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = Math.max(0.8, trimW * 0.004);
      ctx.stroke();

      const flavSize = Math.round(trimW * 0.038);
      ctx.font = `400 ${flavSize}px ${fontStack}`;
      ctx.fillStyle = pal.ink;
      const lines = wrapText(ctx, config.flavor, contentW - trimW * 0.06, 3);
      const lineH = flavSize * 1.35;
      let ly = cursorY + flavSize * 1.35;
      for (const line of lines) {
        if (ly > cursorY + boxH - flavSize * 0.3) break;
        ctx.fillText(line, contentX + trimW * 0.03, ly);
        ly += lineH;
      }
    }
  }

  // Optional holographic foil preview sheen (mockup only, never printed on matte cardstock)
  if (mode === "mockup" && config.holoPreview) {
    const sheen = ctx.createLinearGradient(0, 0, trimW, trimH);
    sheen.addColorStop(0, "rgba(255,255,255,0)");
    sheen.addColorStop(0.28, "rgba(255,255,255,0.22)");
    sheen.addColorStop(0.42, "rgba(186,230,253,0.14)");
    sheen.addColorStop(0.55, "rgba(253,230,138,0.14)");
    sheen.addColorStop(0.68, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, trimW, trimH);
  }

  ctx.restore();
  return canvas;
}

export function computeCardSheetLayout(size: CardSizeId, paper: CardPaperSize) {
  const spec = CARD_SIZES[size];
  const pageWmm = paper === "a4" ? 210 : 215.9;
  const pageHmm = paper === "a4" ? 297 : 279.4;
  const marginMm = 7;
  const headerMm = 10;
  const gapMm = 2;
  const usableW = pageWmm - marginMm * 2;
  const usableH = pageHmm - marginMm * 2 - headerMm;
  const cols = Math.max(1, Math.floor((usableW + gapMm) / (spec.wMm + gapMm)));
  const rows = Math.max(1, Math.floor((usableH + gapMm) / (spec.hMm + gapMm)));
  return { pageWmm, pageHmm, marginMm, headerMm, gapMm, cols, rows, perPage: cols * rows, spec };
}

async function canvasToBytes(canvas: HTMLCanvasElement, mime: "image/png" | "image/jpeg", quality = 0.94): Promise<Uint8Array> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Canvas encode failed"))), mime, quality);
  });
  return new Uint8Array(await blob.arrayBuffer());
}

export interface CardItem {
  name: string;
  canvas: HTMLCanvasElement;
}

/**
 * Generate an exact 1:1 physical-millimeter Print-and-Play PDF (9-up Poker/Photocard/Mini or 4-up Tarot)
 * with corner crop marks and a 50 mm scale calibration bar.
 */
export async function generateCardPdf(items: CardItem[], config: CardConfig): Promise<Uint8Array> {
  if (items.length === 0) throw new Error("At least one card artwork is required");
  const layout = computeCardSheetLayout(config.size, config.paper);
  const { pageWmm, pageHmm, marginMm, headerMm, gapMm, cols, perPage, spec } = layout;

  const isBatchSet = items.length > 1;
  const totalSlots = isBatchSet ? items.length : Math.max(1, Math.min(18, config.copies));
  const uniqueSources = isBatchSet ? items : [items[0]];
  const pageCount = Math.max(1, Math.ceil(totalSlots / perPage));

  const rendered: { jpg: Uint8Array; w: number; h: number }[] = [];
  for (let i = 0; i < uniqueSources.length; i++) {
    const item = uniqueSources[i];
    const idxLabel = isBatchSet ? `#${String(i + 1).padStart(2, "0")}/${uniqueSources.length}` : undefined;
    const c = renderCardCanvas(item.canvas, config, 300, "trim", idxLabel);
    const jpg = await canvasToBytes(c, "image/jpeg", 0.94);
    rendered.push({ jpg, w: c.width, h: c.height });
  }

  const chunks: (Uint8Array | string)[] = [];
  const offsets: number[] = [0];
  let bytePos = 0;
  const pushStr = (s: string) => {
    chunks.push(s);
    bytePos += s.length;
  };
  const pushBin = (b: Uint8Array) => {
    chunks.push(b);
    bytePos += b.length;
  };

  pushStr("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n");
  const startObj = (id: number) => {
    offsets[id] = bytePos;
    pushStr(`${id} 0 obj\n`);
  };
  const endObj = () => pushStr("endobj\n");

  const firstImgId = 4;
  const firstPageId = firstImgId + rendered.length;
  const pageIds = Array.from({ length: pageCount }, (_, i) => firstPageId + i * 2);

  startObj(1);
  pushStr("<< /Type /Catalog /Pages 2 0 R >>\n");
  endObj();

  startObj(2);
  pushStr(`<< /Type /Pages /Count ${pageCount} /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] >>\n`);
  endObj();

  startObj(3);
  pushStr("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\n");
  endObj();

  for (let i = 0; i < rendered.length; i++) {
    const img = rendered[i];
    startObj(firstImgId + i);
    pushStr(
      `<< /Type /XObject /Subtype /Image /Width ${img.w} /Height ${img.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.jpg.length} >>\nstream\n`,
    );
    pushBin(img.jpg);
    pushStr("\nendstream\n");
    endObj();
  }

  const pageWpt = (pageWmm * PT_PER_MM).toFixed(2);
  const pageHpt = (pageHmm * PT_PER_MM).toFixed(2);
  const safeAscii = (s: string) => s.replace(/[^\x20-\x7E]/g, "").replace(/[()\\]/g, "");

  for (let p = 0; p < pageCount; p++) {
    const pageId = pageIds[p];
    const contentId = pageId + 1;
    const ops: string[] = [];

    const titleStr = safeAscii(
      `Almighty 1:1 Trading Card Sheet | ${spec.wMm}x${spec.hMm} mm (${perPage}-up) | Print at 100% Actual Size (${p + 1}/${pageCount})`,
    );
    const topYpt = (pageHmm - marginMm - 3.5) * PT_PER_MM;
    ops.push("BT /F1 8.5 Tf 0.15 0.15 0.15 rg");
    ops.push(`${(marginMm * PT_PER_MM).toFixed(2)} ${topYpt.toFixed(2)} Td (${titleStr}) Tj ET`);

    // 50 mm physical scale calibration ruler bar
    const barWpt = 50 * PT_PER_MM;
    const barXpt = (pageWmm - marginMm - 50) * PT_PER_MM;
    const barYpt = (pageHmm - marginMm - 5) * PT_PER_MM;
    ops.push("0.1 0.1 0.1 RG 0.8 w");
    ops.push(`${barXpt.toFixed(2)} ${barYpt.toFixed(2)} m ${(barXpt + barWpt).toFixed(2)} ${barYpt.toFixed(2)} l S`);
    ops.push(`${barXpt.toFixed(2)} ${(barYpt - 2.2).toFixed(2)} m ${barXpt.toFixed(2)} ${(barYpt + 2.2).toFixed(2)} l S`);
    ops.push(`${(barXpt + barWpt).toFixed(2)} ${(barYpt - 2.2).toFixed(2)} m ${(barXpt + barWpt).toFixed(2)} ${(barYpt + 2.2).toFixed(2)} l S`);
    ops.push(`BT /F1 6.5 Tf 0.25 0.25 0.25 rg ${(barXpt + barWpt / 2 - 26).toFixed(2)} ${(barYpt + 3.2).toFixed(2)} Td (50 mm scale check) Tj ET`);

    const startIdx = p * perPage;
    const endIdx = Math.min(totalSlots, startIdx + perPage);
    const usedImgs = new Set<number>();
    const gridWmm = cols * spec.wMm + (cols - 1) * gapMm;
    const startXmm = (pageWmm - gridWmm) / 2;
    const wPt = spec.wMm * PT_PER_MM;
    const hPt = spec.hMm * PT_PER_MM;

    for (let idx = startIdx; idx < endIdx; idx++) {
      const slot = idx - startIdx;
      const col = slot % cols;
      const row = Math.floor(slot / cols);
      const xMm = startXmm + col * (spec.wMm + gapMm);
      const topMm = marginMm + headerMm + row * (spec.hMm + gapMm);
      const yMm = pageHmm - topMm - spec.hMm;

      const xPt = xMm * PT_PER_MM;
      const yPt = yMm * PT_PER_MM;
      const imgIdx = isBatchSet ? idx : 0;
      usedImgs.add(imgIdx);
      ops.push(`q ${wPt.toFixed(2)} 0 0 ${hPt.toFixed(2)} ${xPt.toFixed(2)} ${yPt.toFixed(2)} cm /Im${imgIdx} Do Q`);

      if (config.showCropMarks) {
        const m = 4.5; // tick length in pt
        ops.push("0.35 0.35 0.35 RG 0.45 w");
        // Subtle hairline border around card trim
        ops.push(`${xPt.toFixed(2)} ${yPt.toFixed(2)} ${wPt.toFixed(2)} ${hPt.toFixed(2)} re S`);
        // Corner ticks slightly outside
        const corners: [number, number, number, number][] = [
          [xPt, yPt, -1, -1],
          [xPt + wPt, yPt, 1, -1],
          [xPt, yPt + hPt, -1, 1],
          [xPt + wPt, yPt + hPt, 1, 1],
        ];
        for (const [cx, cy, dx, dy] of corners) {
          ops.push(`${cx.toFixed(2)} ${cy.toFixed(2)} m ${(cx + dx * m).toFixed(2)} ${cy.toFixed(2)} l S`);
          ops.push(`${cx.toFixed(2)} ${cy.toFixed(2)} m ${cx.toFixed(2)} ${(cy + dy * m).toFixed(2)} l S`);
        }
      }
    }

    const contentStr = ops.join("\n") + "\n";
    const xobjDict = Array.from(usedImgs).map((i) => `/Im${i} ${firstImgId + i} 0 R`).join(" ");

    startObj(pageId);
    pushStr(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWpt} ${pageHpt}] /Resources << /Font << /F1 3 0 R >> /XObject << ${xobjDict} >> >> /Contents ${contentId} 0 R >>\n`,
    );
    endObj();

    startObj(contentId);
    pushStr(`<< /Length ${contentStr.length} >>\nstream\n${contentStr}endstream\n`);
    endObj();
  }

  const xrefPos = bytePos;
  const totalObjs = firstPageId + pageCount * 2;
  pushStr(`xref\n0 ${totalObjs}\n0000000000 65535 f \n`);
  for (let i = 1; i < totalObjs; i++) {
    pushStr(`${String(offsets[i] ?? 0).padStart(10, "0")} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`);

  const out = new Uint8Array(bytePos);
  let cursor = 0;
  for (const ch of chunks) {
    if (typeof ch === "string") {
      for (let i = 0; i < ch.length; i++) out[cursor++] = ch.charCodeAt(i);
    } else {
      out.set(ch, cursor);
      cursor += ch.length;
    }
  }
  return out;
}

/** Package 1:1 Print-and-Play PDF + 300 DPI exact trim PNGs + 300 DPI +3 mm full-bleed print-shop PNGs into one ZIP. */
export async function buildCardZip(
  items: CardItem[],
  config: CardConfig,
  stem = "trading-cards",
): Promise<{ bytes: Uint8Array; fileCount: number }> {
  const safe = (stem.toLowerCase().replace(/[^a-z0-9-_]+/g, "-").replace(/^-|-$/g, "") || "trading-cards").slice(0, 36);
  const spec = CARD_SIZES[config.size];
  const pdfBytes = await generateCardPdf(items, config);

  const files: Record<string, Uint8Array | [Uint8Array, { level: 0 }]> = {
    [`01-${safe}-${spec.id}-${config.paper}-1to1-pnp.pdf`]: [pdfBytes, { level: 0 }],
  };

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const num = String(i + 1).padStart(2, "0");
    const slug = (it.name.toLowerCase().replace(/[^a-z0-9-_]+/g, "-").replace(/^-|-$/g, "") || `card-${num}`).slice(0, 28);
    const idxLabel = items.length > 1 ? `#${num}/${items.length}` : undefined;
    const trimC = renderCardCanvas(it.canvas, config, 300, "trim", idxLabel);
    const bleedC = renderCardCanvas(it.canvas, config, 300, "bleed", idxLabel);
    const [trimPng, bleedPng] = await Promise.all([
      canvasToBytes(trimC, "image/png"),
      canvasToBytes(bleedC, "image/png"),
    ]);
    files[`trim-300dpi/${num}-${slug}.png`] = [trimPng, { level: 0 }];
    files[`printshop-3mm-bleed-300dpi/${num}-${slug}-bleed.png`] = [bleedPng, { level: 0 }];
  }

  const readme = [
    `Almighty 1:1 Custom Trading Card / Photocard Print-and-Play Pack (${safe})`,
    `========================================================================`,
    `Card format: ${spec.label} (${spec.wMm} x ${spec.hMm} mm trim, +${spec.bleedMm} mm print-shop bleed)`,
    `Paper size: ${config.paper.toUpperCase()}`,
    `Unique cards: ${items.length}`,
    ``,
    `PRINT-AND-PLAY AT HOME:`,
    `  1. Open 01-${safe}-${spec.id}-${config.paper}-1to1-pnp.pdf and print at 100% Actual Size (disable Fit to Page).`,
    `  2. Verify the 50 mm scale bar at top right with a ruler.`,
    `  3. Print on 250-300 gsm cardstock (or plain paper slipped into a sleeve over a spare TCG card).`,
    `  4. Cut cleanly along the hairline corner crop marks.`,
    ``,
    `PROFESSIONAL PRINT SHOPS (MakePlayingCards, DriveThruCards, PixivFACTORY, Snaps):`,
    `  - Upload the 300 DPI +3 mm full-bleed PNGs inside printshop-3mm-bleed-300dpi/.`,
  ].join("\n");

  files["README.txt"] = strToU8(readme);
  return { bytes: zipSync(files), fileCount: Object.keys(files).length };
}
