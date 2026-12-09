import type { SongLog } from "@/types/song";

export type ShareCardMode = "single" | "day" | "month";
export type ShareCardTheme =
  | "replay"
  | "wrapped"
  | "liquid"
  | "receipt"
  | "poster";
export type ShareCardAspect = "story" | "portrait" | "wide";

export interface ShareCardPayload {
  mode: ShareCardMode;
  songs: SongLog[];
  title: string;
  subtitle?: string;
  dateLabel?: string;
  username?: string;
}

export interface ShareCardOptions {
  theme: ShareCardTheme;
  aspect: ShareCardAspect;
  featuredSongId?: string | null;
  useAutoColor?: boolean;
  showDate?: boolean;
  showUsername?: boolean;
  showRating?: boolean;
  showMemo?: boolean;
  showWaveform?: boolean;
}

export const SHARE_CARD_THEMES: {
  id: ShareCardTheme;
  name: string;
  desc: string;
  swatch: string;
}[] = [
  {
    id: "replay",
    name: "Replay Glow",
    desc: "Apple Music風・鮮やかグラデ",
    swatch: "from-rose-500 via-fuchsia-500 to-indigo-500",
  },
  {
    id: "wrapped",
    name: "Wrapped Vivid",
    desc: "Spotify風・大胆グラフィック",
    swatch: "from-emerald-400 via-cyan-400 to-violet-600",
  },
  {
    id: "liquid",
    name: "Liquid Glass",
    desc: "iOS透明ガラス＆光彩",
    swatch: "from-sky-400 via-indigo-500 to-fuchsia-500",
  },
  {
    id: "poster",
    name: "Sunset Poster",
    desc: "雑誌・ポスター風",
    swatch: "from-amber-400 via-orange-500 to-rose-600",
  },
  {
    id: "receipt",
    name: "Sound Receipt",
    desc: "音楽レシート風",
    swatch: "from-zinc-200 via-stone-300 to-zinc-400",
  },
];

interface ExtractedPalette {
  primary: string; // rgb(r,g,b)
  secondary: string; // rgb(r,g,b)
  primaryRgba: (a: number) => string;
  secondaryRgba: (a: number) => string;
  darkBg1: string;
  darkBg2: string;
  lightAccent: string;
}

const FONT_SANS =
  '"Geist", "Noto Sans JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", system-ui, sans-serif';
const FONT_MONO =
  '"SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace';

async function loadImageViaProxy(url: string): Promise<HTMLImageElement | null> {
  if (!url) return null;
  const proxiedUrl = `/api/image-proxy?url=${encodeURIComponent(url)}`;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = proxiedUrl;
  });
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return [h * 360, s * 100, l * 100];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255),
  ];
}

function buildPaletteFromRgb(
  p: [number, number, number],
  s: [number, number, number]
): ExtractedPalette {
  const [ph, ps, pl] = rgbToHsl(p[0], p[1], p[2]);
  const [sh, ss, sl] = rgbToHsl(s[0], s[1], s[2]);

  const vp = hslToRgb(ph, Math.min(Math.max(ps, 62), 92), Math.min(Math.max(pl, 50), 64));
  const vs = hslToRgb(sh, Math.min(Math.max(ss, 58), 90), Math.min(Math.max(sl, 48), 62));
  const d1 = hslToRgb(ph, Math.min(ps, 45), 9);
  const d2 = hslToRgb(sh, Math.min(ss, 48), 14);
  const la = hslToRgb(ph, Math.min(Math.max(ps, 72), 95), 78);

  return {
    primary: `rgb(${vp[0]}, ${vp[1]}, ${vp[2]})`,
    secondary: `rgb(${vs[0]}, ${vs[1]}, ${vs[2]})`,
    primaryRgba: (a: number) => `rgba(${vp[0]}, ${vp[1]}, ${vp[2]}, ${a})`,
    secondaryRgba: (a: number) => `rgba(${vs[0]}, ${vs[1]}, ${vs[2]}, ${a})`,
    darkBg1: `rgb(${d1[0]}, ${d1[1]}, ${d1[2]})`,
    darkBg2: `rgb(${d2[0]}, ${d2[1]}, ${d2[2]})`,
    lightAccent: `rgb(${la[0]}, ${la[1]}, ${la[2]})`,
  };
}

function getDefaultPalette(theme: ShareCardTheme): ExtractedPalette {
  if (theme === "wrapped") {
    return buildPaletteFromRgb([16, 185, 129], [139, 92, 246]);
  }
  if (theme === "liquid") {
    return buildPaletteFromRgb([56, 189, 248], [168, 85, 247]);
  }
  if (theme === "poster") {
    return buildPaletteFromRgb([251, 146, 60], [244, 63, 94]);
  }
  return buildPaletteFromRgb([244, 63, 94], [168, 85, 247]);
}

function extractPaletteFromImage(
  img: HTMLImageElement | null,
  theme: ShareCardTheme
): ExtractedPalette {
  if (!img) return getDefaultPalette(theme);
  try {
    const off = document.createElement("canvas");
    off.width = 24;
    off.height = 24;
    const octx = off.getContext("2d");
    if (!octx) return getDefaultPalette(theme);
    octx.drawImage(img, 0, 0, 24, 24);
    const { data } = octx.getImageData(0, 0, 24, 24);

    // Bucket hues into 12 bins to pick dominant & secondary vibrant colors
    const bins: { score: number; r: number; g: number; b: number; count: number }[] =
      Array.from({ length: 12 }, () => ({ score: 0, r: 0, g: 0, b: 0, count: 0 }));

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const [h, s, l] = rgbToHsl(r, g, b);
      if (l < 12 || l > 88 || s < 14) continue;
      const binIdx = Math.floor(((h % 360) / 360) * 12) % 12;
      const weight = (s / 100) * (1 - Math.abs(l - 50) / 55);
      bins[binIdx].score += weight;
      bins[binIdx].r += r;
      bins[binIdx].g += g;
      bins[binIdx].b += b;
      bins[binIdx].count += 1;
    }

    const sorted = bins
      .map((b, idx) => ({ ...b, idx }))
      .filter((b) => b.count > 0)
      .sort((a, b) => b.score - a.score);

    if (sorted.length === 0) return getDefaultPalette(theme);

    const first = sorted[0];
    const pRgb: [number, number, number] = [
      Math.round(first.r / first.count),
      Math.round(first.g / first.count),
      Math.round(first.b / first.count),
    ];

    // Pick a secondary bin that's sufficiently different in hue
    const second =
      sorted.find((b) => {
        const dist = Math.abs(b.idx - first.idx);
        return Math.min(dist, 12 - dist) >= 2;
      }) ?? sorted[1];

    let sRgb: [number, number, number];
    if (second) {
      sRgb = [
        Math.round(second.r / second.count),
        Math.round(second.g / second.count),
        Math.round(second.b / second.count),
      ];
    } else {
      const [h, s, l] = rgbToHsl(pRgb[0], pRgb[1], pRgb[2]);
      sRgb = hslToRgb((h + 55) % 360, Math.max(s, 65), l);
    }

    return buildPaletteFromRgb(pRgb, sRgb);
  } catch {
    return getDefaultPalette(theme);
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius = 0
) {
  ctx.save();
  if (radius > 0) {
    drawRoundedRect(ctx, x, y, w, h, radius);
    ctx.clip();
  }
  const scale = Math.max(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  const dx = x + (w - dw) / 2;
  const dy = y + (h - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
}

function drawVinylFallback(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  radius: number,
  palette: ExtractedPalette
) {
  ctx.save();
  drawRoundedRect(ctx, x, y, size, size, radius);
  ctx.clip();

  const grad = ctx.createLinearGradient(x, y, x + size, y + size);
  grad.addColorStop(0, palette.primary);
  grad.addColorStop(1, palette.secondary);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, size, size);

  const cx = x + size / 2;
  const cy = y + size / 2;
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = Math.max(1.5, size * 0.008);
  for (const ratio of [0.38, 0.29, 0.2]) {
    ctx.beginPath();
    ctx.arc(cx, cy, size * ratio, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.font = `700 ${Math.round(size * 0.24)}px ${FONT_SANS}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("♪", cx, cy + size * 0.02);
  ctx.restore();
}

function drawWaveformBars(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  seedText: string,
  palette: ExtractedPalette
) {
  let seed = 17;
  for (let i = 0; i < seedText.length; i++) {
    seed = (seed * 31 + seedText.charCodeAt(i)) % 9973;
  }

  const barCount = Math.max(24, Math.floor(w / 14));
  const gap = 5;
  const barW = Math.max(3, (w - gap * (barCount - 1)) / barCount);

  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, palette.lightAccent);
  grad.addColorStop(0.5, "#ffffff");
  grad.addColorStop(1, palette.secondary);

  ctx.save();
  ctx.fillStyle = grad;
  for (let i = 0; i < barCount; i++) {
    const t = i / (barCount - 1);
    const envelope = Math.sin(t * Math.PI); // taper ends gracefully
    const pseudo =
      0.35 +
      0.65 * Math.abs(Math.sin((i + 1) * 1.37 + seed * 0.19) * Math.cos(i * 0.63 + seed));
    const barH = Math.max(6, h * (0.2 + 0.8 * envelope * pseudo));
    const bx = x + i * (barW + gap);
    const by = y + (h - barH) / 2;
    ctx.globalAlpha = 0.45 + 0.55 * envelope;
    drawRoundedRect(ctx, bx, by, barW, barH, barW / 2);
    ctx.fill();
  }
  ctx.restore();
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let result = text;
  while (result.length > 0 && ctx.measureText(`${result}…`).width > maxWidth) {
    result = result.slice(0, -1);
  }
  return `${result}…`;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const lines: string[] = [];
  const paragraphs = text.replace(/\r\n/g, "\n").split("\n");

  for (const para of paragraphs) {
    let current = "";
    for (const ch of para) {
      const test = current + ch;
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current);
        current = ch;
        if (lines.length === maxLines) break;
      } else {
        current = test;
      }
    }
    if (lines.length === maxLines) break;
    if (current) lines.push(current);
    if (lines.length === maxLines) break;
  }

  if (lines.length > maxLines) return lines.slice(0, maxLines);
  if (lines.length === maxLines) {
    const last = lines[maxLines - 1];
    if (text.length > lines.join("").length) {
      lines[maxLines - 1] = truncateText(ctx, `${last}…`, maxWidth);
    }
  }
  return lines;
}

function drawBackground(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  theme: ShareCardTheme,
  heroImg: HTMLImageElement | null,
  palette: ExtractedPalette
) {
  if (theme === "receipt") {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#15151b");
    bg.addColorStop(1, "#08080c");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "rgba(255,255,255,0.05)";
    for (let x = 32; x < W; x += 36) {
      for (let y = 32; y < H; y += 36) {
        ctx.fillRect(x, y, 2, 2);
      }
    }
    return;
  }

  // Deep base tinted by extracted palette
  const baseGrad = ctx.createLinearGradient(0, 0, W, H);
  baseGrad.addColorStop(0, palette.darkBg1);
  baseGrad.addColorStop(0.55, palette.darkBg2);
  baseGrad.addColorStop(1, "#07070d");
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  // Blurred artwork aura
  if (heroImg && theme !== "wrapped") {
    ctx.save();
    ctx.globalAlpha = theme === "replay" ? 0.38 : theme === "liquid" ? 0.3 : 0.22;
    ctx.filter = "blur(76px) saturate(165%)";
    drawCoverImage(ctx, heroImg, -100, -100, W + 200, H + 200);
    ctx.restore();
  }

  // Spotify Wrapped bold graphic ribbons & geometric shapes
  if (theme === "wrapped") {
    ctx.save();
    // Large diagonal vivid band
    const band = ctx.createLinearGradient(0, 0, W, H);
    band.addColorStop(0, palette.primaryRgba(0.85));
    band.addColorStop(1, palette.secondaryRgba(0.75));
    ctx.fillStyle = band;
    ctx.beginPath();
    ctx.moveTo(W * 0.45, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, H * 0.42);
    ctx.lineTo(W * 0.15, H * 0.18);
    ctx.closePath();
    ctx.fill();

    // Vivid bottom-left circle accent
    ctx.beginPath();
    ctx.arc(W * 0.1, H * 0.9, W * 0.36, 0, Math.PI * 2);
    ctx.fillStyle = palette.secondaryRgba(0.32);
    ctx.fill();

    // Crisp concentric graphic rings
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 3;
    for (const r of [W * 0.22, W * 0.3, W * 0.38]) {
      ctx.beginPath();
      ctx.arc(W * 0.92, H * 0.82, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Luminous radial aurora pools (Replay / Liquid / Poster)
  const orb1 = ctx.createRadialGradient(
    W * 0.82,
    H * 0.16,
    10,
    W * 0.82,
    H * 0.16,
    W * 0.65
  );
  orb1.addColorStop(0, palette.primaryRgba(0.45));
  orb1.addColorStop(1, palette.primaryRgba(0));
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, W, H);

  const orb2 = ctx.createRadialGradient(
    W * 0.14,
    H * 0.86,
    10,
    W * 0.14,
    H * 0.86,
    W * 0.6
  );
  orb2.addColorStop(0, palette.secondaryRgba(0.38));
  orb2.addColorStop(1, palette.secondaryRgba(0));
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, W, H);

  // Subtle dark readability vignette
  const vignette = ctx.createLinearGradient(0, 0, 0, H);
  vignette.addColorStop(0, "rgba(6,6,12,0.18)");
  vignette.addColorStop(0.5, "rgba(6,6,12,0.12)");
  vignette.addColorStop(1, "rgba(6,6,12,0.52)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);
}

function drawGlassSurface(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  strong = false
) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, r);
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, strong ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.11)");
  grad.addColorStop(1, strong ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.04)");
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = strong ? "rgba(255,255,255,0.28)" : "rgba(255,255,255,0.16)";
  ctx.lineWidth = strong ? 2 : 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawReceiptCard(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  payload: ShareCardPayload,
  opts: Required<ShareCardOptions>
) {
  const isWide = opts.aspect === "wide";
  const isStory = opts.aspect === "story";
  const padX = isWide ? 180 : 88;
  const padY = isWide ? 42 : isStory ? 180 : 72;
  const cardW = W - padX * 2;
  const cardH = H - padY * 2;

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.58)";
  ctx.shadowBlur = 44;
  ctx.shadowOffsetY = 20;
  drawRoundedRect(ctx, padX, padY, cardW, cardH, 24);
  ctx.fillStyle = "#f4f1ea";
  ctx.fill();
  ctx.restore();

  const innerX = padX + 54;
  const innerW = cardW - 108;
  let y = padY + 60;

  ctx.fillStyle = "#18181b";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.font = `700 ${isWide ? 28 : 34}px ${FONT_MONO}`;
  ctx.fillText("MUSIC LOG RECEIPT ☆", W / 2, y);
  y += isWide ? 42 : 50;

  const metaParts: string[] = [];
  if (opts.showDate) metaParts.push(payload.dateLabel || payload.title);
  if (opts.showUsername) metaParts.push(`@${payload.username || "music-lover"}`);
  if (metaParts.length > 0) {
    ctx.fillStyle = "#52525b";
    ctx.font = `500 ${isWide ? 17 : 20}px ${FONT_MONO}`;
    ctx.fillText(metaParts.join("  ·  "), W / 2, y);
    y += isWide ? 36 : 46;
  }

  const drawDivider = (py: number) => {
    ctx.save();
    ctx.strokeStyle = "#a1a1aa";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(innerX, py);
    ctx.lineTo(innerX + innerW, py);
    ctx.stroke();
    ctx.restore();
  };

  drawDivider(y);
  y += 22;

  ctx.fillStyle = "#71717a";
  ctx.font = `700 ${isWide ? 15 : 18}px ${FONT_MONO}`;
  ctx.textAlign = "left";
  ctx.fillText("NO.  TRACK / ARTIST", innerX, y);
  if (opts.showRating) {
    ctx.textAlign = "right";
    ctx.fillText("RATING", innerX + innerW, y);
  }
  y += isWide ? 30 : 36;
  drawDivider(y);
  y += 24;

  const maxRows = isWide ? 6 : isStory ? 12 : 9;
  const displayed = payload.songs.slice(0, maxRows);
  const rowHeight = isWide ? 46 : isStory ? 84 : 72;

  displayed.forEach((song, idx) => {
    const num = String(idx + 1).padStart(2, "0");
    ctx.textAlign = "left";
    ctx.fillStyle = "#18181b";
    ctx.font = `700 ${isWide ? 20 : 25}px ${FONT_SANS}`;
    const titleStr = truncateText(
      ctx,
      `${num}  ${song.title}`,
      innerW - (opts.showRating ? 150 : 20)
    );
    ctx.fillText(titleStr, innerX, y);

    if (opts.showRating) {
      ctx.textAlign = "right";
      ctx.fillStyle = "#18181b";
      ctx.font = `700 ${isWide ? 18 : 22}px ${FONT_MONO}`;
      ctx.fillText(song.rating ? "★".repeat(song.rating) : "-----", innerX + innerW, y + 2);
    }

    if (!isWide) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#71717a";
      ctx.font = `500 18px ${FONT_SANS}`;
      ctx.fillText(
        truncateText(ctx, `     ${song.artist || "Unknown Artist"}`, innerW - 140),
        innerX,
        y + 32
      );
    }

    y += rowHeight;
  });

  if (payload.songs.length > maxRows) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#71717a";
    ctx.font = `600 18px ${FONT_MONO}`;
    ctx.fillText(`+ ${payload.songs.length - maxRows} MORE TRACKS`, W / 2, y);
  }

  const footerY = padY + cardH - (isWide ? 96 : 140);
  drawDivider(footerY);

  ctx.textAlign = "left";
  ctx.fillStyle = "#18181b";
  ctx.font = `700 ${isWide ? 20 : 24}px ${FONT_MONO}`;
  ctx.fillText("TOTAL TRACKS:", innerX, footerY + 22);
  ctx.textAlign = "right";
  ctx.fillText(`${payload.songs.length} SONGS`, innerX + innerW, footerY + 22);

  const barY = footerY + (isWide ? 56 : 72);
  const barH = isWide ? 24 : 36;
  const barStart = W / 2 - 140;
  ctx.fillStyle = "#18181b";
  for (let i = 0; i < 42; i++) {
    const bw = (i * 7 + 3) % 4 === 0 ? 4 : 2;
    if (i % 3 !== 0) {
      ctx.fillRect(barStart + i * 6.8, barY, bw, barH);
    }
  }
}

export async function renderShareCardToCanvas(
  canvas: HTMLCanvasElement,
  payload: ShareCardPayload,
  rawOptions: ShareCardOptions
): Promise<void> {
  const opts: Required<ShareCardOptions> = {
    theme: rawOptions.theme,
    aspect: rawOptions.aspect,
    featuredSongId: rawOptions.featuredSongId ?? null,
    useAutoColor: rawOptions.useAutoColor ?? true,
    showDate: rawOptions.showDate ?? true,
    showUsername: rawOptions.showUsername ?? true,
    showRating: rawOptions.showRating ?? true,
    showMemo: rawOptions.showMemo ?? true,
    showWaveform: rawOptions.showWaveform ?? true,
  };

  const W =
    opts.aspect === "wide" ? 1200 : 1080;
  const H =
    opts.aspect === "story" ? 1920 : opts.aspect === "portrait" ? 1350 : 630;
  canvas.width = W;
  canvas.height = H;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Order songs with featuredSongId first so its artwork drives the hero & palette
  const orderedSongs = [...payload.songs];
  if (opts.featuredSongId) {
    const idx = orderedSongs.findIndex((s) => s.id === opts.featuredSongId);
    if (idx > 0) {
      const [picked] = orderedSongs.splice(idx, 1);
      orderedSongs.unshift(picked);
    }
  }

  // Preload up to 9 unique artwork images
  const imageMap = new Map<string, HTMLImageElement>();
  const uniqueUrls = Array.from(
    new Set(
      orderedSongs
        .map((s) => s.artwork_url)
        .filter((u): u is string => Boolean(u))
    )
  ).slice(0, 9);

  await Promise.all(
    uniqueUrls.map(async (url) => {
      const img = await loadImageViaProxy(url);
      if (img) imageMap.set(url, img);
    })
  );

  const featuredSong = orderedSongs[0] ?? null;
  const heroImg =
    (featuredSong?.artwork_url && imageMap.get(featuredSong.artwork_url)) ||
    (uniqueUrls.length > 0 ? imageMap.get(uniqueUrls[0]) ?? null : null);

  const palette = opts.useAutoColor
    ? extractPaletteFromImage(heroImg, opts.theme)
    : getDefaultPalette(opts.theme);

  drawBackground(ctx, W, H, opts.theme, heroImg, palette);

  if (opts.theme === "receipt") {
    drawReceiptCard(ctx, W, H, { ...payload, songs: orderedSongs }, opts);
    return;
  }

  const isWide = opts.aspect === "wide";
  const isStory = opts.aspect === "story";
  const pad = isWide ? 56 : 72;
  const topSafe = isStory ? 130 : isWide ? 52 : 66;
  const bottomSafe = isStory ? 120 : isWide ? 44 : 58;

  // Outer Liquid Glass specular border frame
  ctx.save();
  drawRoundedRect(ctx, 26, 26, W - 52, H - 52, 38);
  ctx.strokeStyle =
    opts.theme === "liquid"
      ? "rgba(255,255,255,0.28)"
      : "rgba(255,255,255,0.14)";
  ctx.lineWidth = opts.theme === "liquid" ? 2.5 : 1.5;
  ctx.stroke();
  ctx.restore();

  // Top Header Bar
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";

  const badgeLabel =
    payload.mode === "single"
      ? opts.theme === "wrapped"
        ? "NOW PLAYING · TRACK LOG"
        : "MUSIC REPLAY · 新しく聞いた曲☆"
      : payload.mode === "day"
      ? "DAILY REPLAY · その日聴いた曲"
      : "MONTHLY REPLAY · 月間まとめ";

  ctx.font = `700 ${isWide ? 17 : 22}px ${FONT_SANS}`;
  const badgeW = ctx.measureText(badgeLabel).width + 38;
  drawRoundedRect(ctx, pad, topSafe - 4, badgeW, isWide ? 38 : 46, 999);
  ctx.fillStyle = palette.primaryRgba(0.28);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.fillText(badgeLabel, pad + 19, topSafe + (isWide ? 15 : 19));

  if (opts.showDate && payload.dateLabel) {
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.font = `700 ${isWide ? 18 : 22}px ${FONT_MONO}`;
    ctx.fillText(payload.dateLabel, W - pad, topSafe + (isWide ? 15 : 19));
  }

  // ========================================================
  // MODE 1: SINGLE SONG
  // ========================================================
  if (payload.mode === "single" && featuredSong) {
    const song = featuredSong;

    if (isWide) {
      const artSize = 376;
      const artX = pad;
      const artY = 136;

      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.6)";
      ctx.shadowBlur = 44;
      ctx.shadowOffsetY = 18;
      if (heroImg) {
        drawCoverImage(ctx, heroImg, artX, artY, artSize, artSize, 28);
      } else {
        drawVinylFallback(ctx, artX, artY, artSize, 28, palette);
      }
      ctx.restore();

      const textX = artX + artSize + 52;
      const maxW = W - textX - pad;
      let ty = artY + 34;

      ctx.textAlign = "left";
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 48px ${FONT_SANS}`;
      wrapText(ctx, song.title, maxW, 2).forEach((line) => {
        ctx.fillText(line, textX, ty);
        ty += 58;
      });

      ctx.fillStyle = "rgba(255,255,255,0.78)";
      ctx.font = `600 26px ${FONT_SANS}`;
      ctx.fillText(
        truncateText(ctx, song.artist || "Unknown Artist", maxW),
        textX,
        ty + 4
      );
      ty += 48;

      if (opts.showRating && song.rating) {
        ctx.fillStyle = "#fbbf24";
        ctx.font = `700 28px ${FONT_SANS}`;
        ctx.fillText("★".repeat(song.rating) + "☆".repeat(5 - song.rating), textX, ty + 4);
        ty += 44;
      }

      if (opts.showWaveform) {
        drawWaveformBars(ctx, textX, ty + 4, maxW, 38, song.title, palette);
        ty += 56;
      }

      if (opts.showMemo && song.memo) {
        const boxH = Math.min(112, artY + artSize - ty);
        if (boxH >= 64) {
          drawGlassSurface(ctx, textX, ty, maxW, boxH, 20);
          ctx.fillStyle = "rgba(255,255,255,0.92)";
          ctx.font = `400 20px ${FONT_SANS}`;
          wrapText(ctx, song.memo, maxW - 36, 3).forEach((line, i) => {
            ctx.fillText(line, textX + 18, ty + 28 + i * 26);
          });
        }
      }
    } else {
      // Portrait (1080x1350) & Story (1080x1920)
      const artSize = isStory ? 740 : 610;
      const artX = (W - artSize) / 2;
      const artY = isStory ? 250 : 158;

      ctx.save();
      ctx.shadowColor = palette.primaryRgba(0.5);
      ctx.shadowBlur = 70;
      ctx.shadowOffsetY = 26;
      if (heroImg) {
        drawCoverImage(ctx, heroImg, artX, artY, artSize, artSize, 38);
      } else {
        drawVinylFallback(ctx, artX, artY, artSize, 38, palette);
      }
      ctx.restore();

      // Specular glass border on artwork
      ctx.save();
      drawRoundedRect(ctx, artX, artY, artSize, artSize, 38);
      ctx.strokeStyle = "rgba(255,255,255,0.32)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      let ty = artY + artSize + (isStory ? 84 : 62);
      const maxW = W - pad * 2;

      ctx.textAlign = "left";
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 ${isStory ? 62 : 54}px ${FONT_SANS}`;
      wrapText(ctx, song.title, maxW, 2).forEach((line) => {
        ctx.fillText(line, pad, ty);
        ty += isStory ? 74 : 64;
      });

      ctx.fillStyle = "rgba(255,255,255,0.78)";
      ctx.font = `600 ${isStory ? 34 : 28}px ${FONT_SANS}`;
      ctx.fillText(
        truncateText(ctx, song.artist || "Unknown Artist", maxW),
        pad,
        ty + 6
      );
      ty += isStory ? 68 : 54;

      if (opts.showRating && song.rating) {
        ctx.fillStyle = "#fbbf24";
        ctx.font = `700 ${isStory ? 36 : 30}px ${FONT_SANS}`;
        ctx.fillText(
          "★".repeat(song.rating) + "☆".repeat(5 - song.rating),
          pad,
          ty
        );
        ty += isStory ? 56 : 46;
      }

      if (opts.showWaveform) {
        drawWaveformBars(ctx, pad, ty, maxW, isStory ? 58 : 42, song.title, palette);
        ty += isStory ? 92 : 66;
      }

      if (opts.showMemo && song.memo) {
        const boxH = Math.min(isStory ? 240 : 155, H - ty - bottomSafe - 48);
        if (boxH >= 80) {
          drawGlassSurface(ctx, pad, ty, maxW, boxH, 26, opts.theme === "liquid");
          ctx.fillStyle = "rgba(255,255,255,0.92)";
          ctx.font = `400 ${isStory ? 28 : 23}px ${FONT_SANS}`;
          wrapText(ctx, song.memo, maxW - 52, isStory ? 5 : 3).forEach((line, i) => {
            ctx.fillText(line, pad + 26, ty + 40 + i * (isStory ? 38 : 32));
          });
        }
      }
    }
  }

  // ========================================================
  // MODE 2: DAY SUMMARY (with Featured Song Spotlight!)
  // ========================================================
  if (payload.mode === "day") {
    const songs = orderedSongs;
    ctx.textAlign = "left";

    if (isWide) {
      // Left: Featured Hero Artwork + Title; Right: Tracklist
      const artSize = 270;
      const artX = pad;
      const artY = 140;

      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.55)";
      ctx.shadowBlur = 36;
      ctx.shadowOffsetY = 14;
      if (heroImg) {
        drawCoverImage(ctx, heroImg, artX, artY, artSize, artSize, 24);
      } else {
        drawVinylFallback(ctx, artX, artY, artSize, 24, palette);
      }
      ctx.restore();

      ctx.fillStyle = "#ffffff";
      ctx.font = `800 38px ${FONT_SANS}`;
      ctx.fillText(payload.title, pad, artY + artSize + 44);

      ctx.fillStyle = palette.lightAccent;
      ctx.font = `700 20px ${FONT_MONO}`;
      ctx.fillText(`${songs.length} TRACKS DISCOVERED`, pad, artY + artSize + 84);

      if (opts.showWaveform) {
        drawWaveformBars(ctx, pad, artY + artSize + 104, artSize, 26, payload.title, palette);
      }

      const listX = pad + artSize + 46;
      const listW = W - listX - pad;
      let ly = 136;

      songs.slice(0, 6).forEach((song, idx) => {
        drawGlassSurface(ctx, listX, ly, listW, 64, 18, idx === 0);
        const thumb = song.artwork_url ? imageMap.get(song.artwork_url) ?? null : null;
        if (thumb) {
          drawCoverImage(ctx, thumb, listX + 10, ly + 8, 48, 48, 10);
        } else {
          drawVinylFallback(ctx, listX + 10, ly + 8, 48, 10, palette);
        }

        ctx.textAlign = "left";
        ctx.fillStyle = "#ffffff";
        ctx.font = `700 21px ${FONT_SANS}`;
        ctx.fillText(
          truncateText(ctx, `${idx + 1}. ${song.title}`, listW - 140),
          listX + 72,
          ly + 24
        );
        ctx.fillStyle = "rgba(255,255,255,0.68)";
        ctx.font = `500 16px ${FONT_SANS}`;
        ctx.fillText(
          truncateText(ctx, song.artist || "—", listW - 140),
          listX + 72,
          ly + 47
        );

        if (opts.showRating && song.rating) {
          ctx.textAlign = "right";
          ctx.fillStyle = "#fbbf24";
          ctx.font = `700 18px ${FONT_SANS}`;
          ctx.fillText(`★${song.rating}`, listX + listW - 18, ly + 33);
        }
        ly += 74;
      });
    } else {
      // Portrait (1080x1350) & Story (1080x1920)
      const listW = W - pad * 2;
      let y = topSafe + 86;

      // Featured Track Hero Banner Card (Apple Music Replay style)
      const heroH = isStory ? 340 : 250;
      const heroArt = heroH - 44;
      drawGlassSurface(ctx, pad, y, listW, heroH, 30, true);

      if (heroImg) {
        drawCoverImage(ctx, heroImg, pad + 22, y + 22, heroArt, heroArt, 22);
      } else {
        drawVinylFallback(ctx, pad + 22, y + 22, heroArt, 22, palette);
      }

      const infoX = pad + heroArt + 50;
      const infoW = listW - heroArt - 76;

      ctx.fillStyle = palette.lightAccent;
      ctx.font = `700 ${isStory ? 22 : 19}px ${FONT_MONO}`;
      ctx.fillText(`FEATURED · ${songs.length} TRACKS`, infoX, y + 54);

      ctx.fillStyle = "#ffffff";
      ctx.font = `800 ${isStory ? 50 : 42}px ${FONT_SANS}`;
      ctx.fillText(truncateText(ctx, payload.title, infoW), infoX, y + (isStory ? 116 : 102));

      if (featuredSong) {
        ctx.fillStyle = "rgba(255,255,255,0.9)";
        ctx.font = `700 ${isStory ? 30 : 24}px ${FONT_SANS}`;
        ctx.fillText(
          truncateText(ctx, `♪ ${featuredSong.title}`, infoW),
          infoX,
          y + (isStory ? 174 : 150)
        );
        ctx.fillStyle = "rgba(255,255,255,0.65)";
        ctx.font = `500 ${isStory ? 24 : 20}px ${FONT_SANS}`;
        ctx.fillText(
          truncateText(ctx, featuredSong.artist || "", infoW),
          infoX,
          y + (isStory ? 214 : 182)
        );
      }

      if (opts.showWaveform) {
        drawWaveformBars(
          ctx,
          infoX,
          y + heroH - (isStory ? 74 : 52),
          infoW,
          isStory ? 42 : 30,
          payload.title,
          palette
        );
      }

      y += heroH + (isStory ? 34 : 26);

      // Tracklist Rows
      const maxVisible = isStory ? 9 : 6;
      const rowH = isStory ? 124 : 112;

      songs.slice(0, maxVisible).forEach((song, idx) => {
        drawGlassSurface(ctx, pad, y, listW, rowH - 14, 22, idx === 0);

        const thumbSize = isStory ? 84 : 74;
        const thumb = song.artwork_url ? imageMap.get(song.artwork_url) ?? null : null;
        if (thumb) {
          drawCoverImage(ctx, thumb, pad + 16, y + 13, thumbSize, thumbSize, 14);
        } else {
          drawVinylFallback(ctx, pad + 16, y + 13, thumbSize, 14, palette);
        }

        ctx.textAlign = "left";
        ctx.fillStyle = palette.lightAccent;
        ctx.font = `700 20px ${FONT_MONO}`;
        ctx.fillText(String(idx + 1).padStart(2, "0"), pad + thumbSize + 36, y + (isStory ? 42 : 36));

        ctx.fillStyle = "#ffffff";
        ctx.font = `700 ${isStory ? 30 : 27}px ${FONT_SANS}`;
        ctx.fillText(
          truncateText(ctx, song.title, listW - thumbSize - 190),
          pad + thumbSize + 78,
          y + (isStory ? 42 : 36)
        );

        ctx.fillStyle = "rgba(255,255,255,0.68)";
        ctx.font = `500 ${isStory ? 22 : 20}px ${FONT_SANS}`;
        ctx.fillText(
          truncateText(ctx, song.artist || "Artist unset", listW - thumbSize - 190),
          pad + thumbSize + 78,
          y + (isStory ? 78 : 70)
        );

        if (opts.showRating && song.rating) {
          ctx.textAlign = "right";
          ctx.fillStyle = "#fbbf24";
          ctx.font = `700 24px ${FONT_SANS}`;
          ctx.fillText(`★ ${song.rating}`, pad + listW - 24, y + (rowH - 14) / 2);
        }

        y += rowH;
      });

      if (songs.length > maxVisible) {
        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        ctx.font = `600 22px ${FONT_MONO}`;
        ctx.fillText(`+ ${songs.length - maxVisible} MORE TRACKS`, W / 2, y + 20);
      }
    }
  }

  // ========================================================
  // MODE 3: MONTH RECAP (Replay / Wrapped Stats + 3x3 Collage)
  // ========================================================
  if (payload.mode === "month") {
    const songs = orderedSongs;
    const daysCount = new Set(songs.map((s) => s.listened_date)).size;
    const rated = songs.filter((s) => typeof s.rating === "number");
    const avgRating =
      rated.length > 0
        ? (
            rated.reduce((sum, s) => sum + (s.rating ?? 0), 0) / rated.length
          ).toFixed(1)
        : "—";

    const collageSongs = [
      ...songs.filter((s) => Boolean(s.artwork_url)),
      ...songs.filter((s) => !s.artwork_url),
    ];

    if (isWide) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 58px ${FONT_SANS}`;
      ctx.fillText(payload.title, pad, 174);

      ctx.fillStyle = palette.lightAccent;
      ctx.font = `700 20px ${FONT_MONO}`;
      ctx.fillText("MONTHLY SOUNDTRACK REPLAY", pad, 224);

      const stats = [
        { label: "TRACKS", value: `${songs.length}` },
        { label: "DAYS", value: `${daysCount}` },
        { label: "AVG", value: `★${avgRating}` },
      ];
      stats.forEach((st, i) => {
        const sx = pad + i * 165;
        const sy = 274;
        drawGlassSurface(ctx, sx, sy, 150, 124, 22, true);
        ctx.fillStyle = "rgba(255,255,255,0.6)";
        ctx.font = `700 15px ${FONT_MONO}`;
        ctx.fillText(st.label, sx + 20, sy + 36);
        ctx.fillStyle = "#ffffff";
        ctx.font = `800 38px ${FONT_SANS}`;
        ctx.fillText(st.value, sx + 20, sy + 86);
      });

      if (opts.showWaveform) {
        drawWaveformBars(ctx, pad, 434, 480, 44, payload.title, palette);
      }

      const cell = 128;
      const gap = 12;
      const gx = W - pad - (cell * 3 + gap * 2);
      const gy = 126;
      for (let i = 0; i < 9; i++) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const cx = gx + col * (cell + gap);
        const cy = gy + row * (cell + gap);
        const s = collageSongs[i];
        const img = s?.artwork_url ? imageMap.get(s.artwork_url) ?? null : null;
        if (img) {
          drawCoverImage(ctx, img, cx, cy, cell, cell, 16);
        } else {
          drawVinylFallback(ctx, cx, cy, cell, 16, palette);
        }
      }
    } else {
      // Portrait (1080x1350) & Story (1080x1920)
      const maxW = W - pad * 2;
      let y = topSafe + 98;

      ctx.textAlign = "left";
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 ${isStory ? 76 : 66}px ${FONT_SANS}`;
      ctx.fillText(payload.title, pad, y);
      y += isStory ? 66 : 54;

      // 3 Stat Glass Cards
      const stats = [
        { label: "聴いた曲数", value: `${songs.length} 曲` },
        { label: "記録日数", value: `${daysCount} 日` },
        { label: "平均評価", value: `★ ${avgRating}` },
      ];
      const boxW = (maxW - 28) / 3;
      const boxH = isStory ? 132 : 114;
      stats.forEach((st, i) => {
        const sx = pad + i * (boxW + 14);
        drawGlassSurface(ctx, sx, y, boxW, boxH, 24, true);
        ctx.fillStyle = "rgba(255,255,255,0.65)";
        ctx.font = `600 18px ${FONT_SANS}`;
        ctx.fillText(st.label, sx + 22, y + 36);
        ctx.fillStyle = "#ffffff";
        ctx.font = `800 ${isStory ? 40 : 34}px ${FONT_SANS}`;
        ctx.fillText(st.value, sx + 22, y + (isStory ? 90 : 78));
      });

      y += boxH + (isStory ? 44 : 30);

      // 3x3 Artwork Collage
      const gridTotal = isStory ? Math.min(maxW, 920) : Math.min(maxW, 800);
      const gx = (W - gridTotal) / 2;
      const gap = 16;
      const cell = (gridTotal - gap * 2) / 3;

      for (let i = 0; i < 9; i++) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const cx = gx + col * (cell + gap);
        const cy = y + row * (cell + gap);
        const s = collageSongs[i];
        const img = s?.artwork_url ? imageMap.get(s.artwork_url) ?? null : null;
        if (img) {
          drawCoverImage(ctx, img, cx, cy, cell, cell, 22);
        } else {
          drawVinylFallback(ctx, cx, cy, cell, 22, palette);
        }

        if (s) {
          ctx.save();
          drawRoundedRect(ctx, cx, cy, cell, cell, 22);
          ctx.clip();
          const overlay = ctx.createLinearGradient(0, cy + cell - 68, 0, cy + cell);
          overlay.addColorStop(0, "rgba(0,0,0,0)");
          overlay.addColorStop(1, "rgba(0,0,0,0.82)");
          ctx.fillStyle = overlay;
          ctx.fillRect(cx, cy + cell - 68, cell, 68);

          ctx.fillStyle = "#ffffff";
          ctx.font = `700 18px ${FONT_SANS}`;
          ctx.fillText(truncateText(ctx, s.title, cell - 24), cx + 12, cy + cell - 22);
          ctx.restore();
        }
      }

      if (isStory && opts.showWaveform) {
        drawWaveformBars(
          ctx,
          pad,
          y + gridTotal + 56,
          maxW,
          56,
          payload.title,
          palette
        );
      }
    }
  }

  // Bottom Footer Branding
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.font = `600 ${isWide ? 16 : 20}px ${FONT_MONO}`;
  ctx.fillText("MUSIC LOG APP · 新しく聞いた曲☆", pad, H - bottomSafe);

  if (opts.showUsername) {
    ctx.textAlign = "right";
    ctx.fillStyle = palette.lightAccent;
    ctx.fillText(`@${payload.username || "music-lover"}`, W - pad, H - bottomSafe);
  }
}

export function buildSnsShareText(payload: ShareCardPayload): string {
  if (payload.mode === "single" && payload.songs[0]) {
    const s = payload.songs[0];
    const stars = s.rating ? ` ${"★".repeat(s.rating)}` : "";
    const lines = [
      `🎵 新しく聞いた曲☆ (${s.listened_date})`,
      `「${s.title}」${s.artist ? ` / ${s.artist}` : ""}${stars}`,
    ];
    if (s.memo) lines.push(`💬 ${s.memo}`);
    lines.push("#新しく聞いた曲 #MusicLog");
    return lines.join("\n");
  }

  if (payload.mode === "day") {
    const lines = [
      `🎧 ${payload.title} に新しく聴いた曲☆（${payload.songs.length}曲）`,
      "",
      ...payload.songs.map(
        (s, i) =>
          `${i + 1}. ${s.title}${s.artist ? ` / ${s.artist}` : ""}${
            s.rating ? ` ★${s.rating}` : ""
          }`
      ),
      "",
      "#新しく聞いた曲 #MusicLog",
    ];
    return lines.join("\n");
  }

  const days = new Set(payload.songs.map((s) => s.listened_date)).size;
  return [
    `📀 ${payload.title} の音楽ログまとめ`,
    `合計 ${payload.songs.length}曲 / ${days}日記録`,
    "",
    ...payload.songs
      .slice(0, 5)
      .map((s) => `・${s.title}${s.artist ? ` / ${s.artist}` : ""}`),
    payload.songs.length > 5 ? `…ほか ${payload.songs.length - 5}曲` : "",
    "",
    "#新しく聞いた曲 #MusicLog",
  ]
    .filter((l, idx, arr) => !(l === "" && arr[idx - 1] === ""))
    .join("\n");
}
