import type { SongLog } from "@/types/song";

export type ShareCardMode = "single" | "day" | "month";
export type ShareCardTheme =
  | "replay"
  | "wrapped"
  | "liquid"
  | "poster"
  | "frosted"
  | "cafe"
  | "soft_wave"
  | "receipt"
  | "vinyl"
  | "game";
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
  fontFamily?: string;
  labels?: {
    statSongs: string;
    statSongsValue: (count: number) => string;
    statDays: string;
    statDaysValue: (count: number) => string;
    statAvg: string;
  };
}

export const SHARE_CARD_THEMES: {
  id: ShareCardTheme;
  name: string;
  desc: string;
  swatch: string;
  category: "common" | "special";
}[] = [
  {
    id: "replay",
    name: "Replay Glow",
    desc: "Apple Music風・鮮やかグラデ",
    swatch: "from-rose-500 via-fuchsia-500 to-indigo-500",
    category: "common",
  },
  {
    id: "wrapped",
    name: "Wrapped Vivid",
    desc: "Spotify風・大胆グラフィック",
    swatch: "from-emerald-400 via-cyan-400 to-violet-600",
    category: "common",
  },
  {
    id: "liquid",
    name: "Liquid Glass",
    desc: "iOS透明ガラス＆光彩",
    swatch: "from-sky-400 via-indigo-500 to-fuchsia-500",
    category: "common",
  },
  {
    id: "poster",
    name: "Sunset Poster",
    desc: "雑誌・ポスター風",
    swatch: "from-amber-400 via-orange-500 to-rose-600",
    category: "common",
  },
  {
    id: "frosted",
    name: "Frosted Light",
    desc: "すりガラス白×淡い光彩",
    swatch: "from-white via-pink-200 to-sky-200",
    category: "common",
  },
  {
    id: "cafe",
    name: "Cafe Cream",
    desc: "ゆるかふぇ・クリーム方眼",
    swatch: "from-amber-100 via-amber-300 to-amber-700",
    category: "common",
  },
  {
    id: "soft_wave",
    name: "Soft Wave",
    desc: "やさしいパステルうねり帯",
    swatch: "from-rose-200 via-violet-200 to-teal-200",
    category: "common",
  },
  {
    id: "receipt",
    name: "Sound Receipt",
    desc: "音楽レシート風",
    swatch: "from-zinc-200 via-stone-300 to-zinc-400",
    category: "special",
  },
  {
    id: "vinyl",
    name: "れこーど",
    desc: "アナログ盤が覗く喫茶風",
    swatch: "from-amber-600 via-stone-800 to-zinc-950",
    category: "special",
  },
  {
    id: "game",
    name: "げーむ",
    desc: "8bitステータス画面風",
    swatch: "from-emerald-400 via-green-600 to-zinc-950",
    category: "special",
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
  '"Geist", "Noto Sans JP", "Hiragino Kaku Gothic ProN", "PingFang SC", "Microsoft YaHei", "Apple SD Gothic Neo", "Malgun Gothic", "Yu Gothic", system-ui, sans-serif';
const FONT_MONO =
  '"SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace';

async function loadImageViaProxy(url: string): Promise<HTMLImageElement | null> {
  if (!url) return null;
  const src =
    url.startsWith("data:") || url.startsWith("/")
      ? url
      : `/api/image-proxy?url=${encodeURIComponent(url)}`;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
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
  if (theme === "liquid" || theme === "frosted") {
    return buildPaletteFromRgb([56, 189, 248], [168, 85, 247]);
  }
  if (theme === "poster" || theme === "vinyl") {
    return buildPaletteFromRgb([251, 146, 60], [217, 119, 6]);
  }
  if (theme === "cafe") {
    return buildPaletteFromRgb([224, 169, 56], [163, 98, 42]);
  }
  if (theme === "soft_wave") {
    return buildPaletteFromRgb([244, 114, 182], [94, 234, 212]);
  }
  if (theme === "game") {
    return buildPaletteFromRgb([74, 222, 128], [34, 211, 238]);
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
  palette: ExtractedPalette,
  lightMode = false
) {
  let seed = 17;
  for (let i = 0; i < seedText.length; i++) {
    seed = (seed * 31 + seedText.charCodeAt(i)) % 9973;
  }

  const barCount = Math.max(24, Math.floor(w / 14));
  const gap = 5;
  const barW = Math.max(3, (w - gap * (barCount - 1)) / barCount);

  const grad = ctx.createLinearGradient(x, y, x + w, y);
  if (lightMode) {
    grad.addColorStop(0, palette.primary);
    grad.addColorStop(0.5, palette.secondary);
    grad.addColorStop(1, palette.primary);
  } else {
    grad.addColorStop(0, palette.lightAccent);
    grad.addColorStop(0.5, "#ffffff");
    grad.addColorStop(1, palette.secondary);
  }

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
    ctx.globalAlpha = lightMode ? 0.55 + 0.4 * envelope : 0.45 + 0.55 * envelope;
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

function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxSize: number,
  minSize: number,
  weight: string,
  fontFamily: string
): number {
  let size = maxSize;
  while (size > minSize) {
    ctx.font = `${weight} ${size}px ${fontFamily}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 1;
  }
  ctx.font = `${weight} ${size}px ${fontFamily}`;
  return size;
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
  palette: ExtractedPalette,
  useAutoColor = true
) {
  if (theme === "receipt") {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#e9e3d5");
    bg.addColorStop(0.55, "#e1d9c8");
    bg.addColorStop(1, "#d6ccb8");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    if (useAutoColor) {
      const tint = ctx.createRadialGradient(W * 0.8, H * 0.15, 20, W * 0.8, H * 0.15, W * 0.85);
      tint.addColorStop(0, palette.primaryRgba(0.16));
      tint.addColorStop(1, palette.primaryRgba(0));
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, W, H);
    }

    // Subtle paper desk grain dots
    ctx.fillStyle = "rgba(82, 68, 52, 0.06)";
    for (let x = 24; x < W; x += 28) {
      for (let y = 24; y < H; y += 28) {
        ctx.fillRect(x, y, 2, 2);
      }
    }
    return;
  }

  if (theme === "frosted") {
    const base = ctx.createLinearGradient(0, 0, W, H);
    base.addColorStop(0, "#fdfdff");
    base.addColorStop(0.55, "#f7f8fc");
    base.addColorStop(1, "#f2f4fa");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);

    if (heroImg) {
      ctx.save();
      ctx.globalAlpha = 0.2;
      ctx.filter = "blur(88px) saturate(155%)";
      drawCoverImage(ctx, heroImg, -100, -100, W + 200, H + 200);
      ctx.restore();
    }

    const orb1 = ctx.createRadialGradient(W * 0.84, H * 0.15, 10, W * 0.84, H * 0.15, W * 0.72);
    orb1.addColorStop(0, palette.primaryRgba(0.36));
    orb1.addColorStop(1, palette.primaryRgba(0));
    ctx.fillStyle = orb1;
    ctx.fillRect(0, 0, W, H);

    const orb2 = ctx.createRadialGradient(W * 0.16, H * 0.86, 10, W * 0.16, H * 0.86, W * 0.68);
    orb2.addColorStop(0, palette.secondaryRgba(0.3));
    orb2.addColorStop(1, palette.secondaryRgba(0));
    ctx.fillStyle = orb2;
    ctx.fillRect(0, 0, W, H);
    return;
  }

  if (theme === "cafe") {
    const base = ctx.createLinearGradient(0, 0, 0, H);
    base.addColorStop(0, "#fdfbf2");
    base.addColorStop(1, "#f8f2e1");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W * 0.5, H * 0.08, 20, W * 0.5, H * 0.08, W * 0.76);
    glow.addColorStop(
      0,
      useAutoColor ? palette.primaryRgba(0.24) : "rgba(242, 203, 99, 0.24)"
    );
    glow.addColorStop(1, "rgba(242, 203, 99, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    if (useAutoColor) {
      const glow2 = ctx.createRadialGradient(W * 0.85, H * 0.88, 20, W * 0.85, H * 0.88, W * 0.62);
      glow2.addColorStop(0, palette.secondaryRgba(0.18));
      glow2.addColorStop(1, palette.secondaryRgba(0));
      ctx.fillStyle = glow2;
      ctx.fillRect(0, 0, W, H);
    }

    // Subtle notebook dot grid
    ctx.fillStyle = "rgba(107, 76, 53, 0.11)";
    const step = 42;
    for (let x = step; x < W; x += step) {
      for (let y = step; y < H; y += step) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return;
  }

  if (theme === "soft_wave") {
    const base = ctx.createLinearGradient(0, 0, W, H);
    base.addColorStop(0, "#fcfaf7");
    base.addColorStop(0.5, "#faf7fb");
    base.addColorStop(1, "#f5f9f8");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    // Soft upper flowing pastel wave
    ctx.beginPath();
    ctx.moveTo(-40, H * 0.16);
    ctx.bezierCurveTo(W * 0.28, H * 0.05, W * 0.62, H * 0.28, W + 40, H * 0.14);
    ctx.lineTo(W + 40, H * 0.36);
    ctx.bezierCurveTo(W * 0.64, H * 0.46, W * 0.3, H * 0.24, -40, H * 0.38);
    ctx.closePath();
    ctx.fillStyle = palette.primaryRgba(0.3);
    ctx.fill();

    // Soft lower flowing pastel wave
    ctx.beginPath();
    ctx.moveTo(-40, H * 0.68);
    ctx.bezierCurveTo(W * 0.32, H * 0.56, W * 0.68, H * 0.8, W + 40, H * 0.64);
    ctx.lineTo(W + 40, H * 0.9);
    ctx.bezierCurveTo(W * 0.65, H * 1.0, W * 0.3, H * 0.78, -40, H * 0.92);
    ctx.closePath();
    ctx.fillStyle = palette.secondaryRgba(0.28);
    ctx.fill();

    // Gentle floating pastel circles
    ctx.beginPath();
    ctx.arc(W * 0.86, H * 0.2, W * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = palette.secondaryRgba(0.22);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(W * 0.12, H * 0.82, W * 0.26, 0, Math.PI * 2);
    ctx.fillStyle = palette.primaryRgba(0.22);
    ctx.fill();

    // Delicate double contour curves
    ctx.strokeStyle = palette.primaryRgba(0.46);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-40, H * 0.39);
    ctx.bezierCurveTo(W * 0.3, H * 0.26, W * 0.65, H * 0.48, W + 40, H * 0.37);
    ctx.stroke();

    ctx.strokeStyle = palette.secondaryRgba(0.46);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-40, H * 0.66);
    ctx.bezierCurveTo(W * 0.32, H * 0.54, W * 0.68, H * 0.78, W + 40, H * 0.62);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (theme === "vinyl") {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, useAutoColor ? palette.darkBg1 : "#1c140e");
    bg.addColorStop(0.55, useAutoColor ? palette.darkBg2 : "#16100b");
    bg.addColorStop(1, "#0f0b08");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const lamp = ctx.createRadialGradient(W * 0.22, H * 0.14, 10, W * 0.22, H * 0.14, W * 0.72);
    lamp.addColorStop(
      0,
      useAutoColor ? palette.primaryRgba(0.36) : "rgba(217, 119, 6, 0.30)"
    );
    lamp.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = lamp;
    ctx.fillRect(0, 0, W, H);

    const lamp2 = ctx.createRadialGradient(W * 0.85, H * 0.88, 10, W * 0.85, H * 0.88, W * 0.65);
    lamp2.addColorStop(
      0,
      useAutoColor ? palette.secondaryRgba(0.28) : "rgba(180, 83, 9, 0.20)"
    );
    lamp2.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = lamp2;
    ctx.fillRect(0, 0, W, H);
    return;
  }

  if (theme === "game") {
    // Deformed toy handheld shell: soft matte pastel/retro body with playful border
    const shellTop = useAutoColor ? palette.lightAccent : "#f3efe4";
    const shellBottom = useAutoColor ? palette.primary : "#e4dece";
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, shellTop);
    bg.addColorStop(1, shellBottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Soft glossy left-edge toy highlight
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    drawRoundedRect(ctx, 18, 18, 22, H - 36, 11);
    ctx.fill();

    // Subtle toy outline frame
    ctx.strokeStyle = "rgba(39, 34, 43, 0.22)";
    ctx.lineWidth = 6;
    drawRoundedRect(ctx, 14, 14, W - 28, H - 28, 42);
    ctx.stroke();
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
  strong = false,
  lightStyle?: "frosted" | "cafe" | "soft_wave"
) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, r);
  if (lightStyle === "cafe") {
    ctx.fillStyle = strong ? "rgba(255, 254, 249, 0.94)" : "rgba(255, 254, 249, 0.84)";
    ctx.fill();
    ctx.strokeStyle = strong ? "rgba(107, 76, 53, 0.24)" : "rgba(107, 76, 53, 0.16)";
    ctx.lineWidth = strong ? 2 : 1.5;
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (lightStyle === "frosted" || lightStyle === "soft_wave") {
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, strong ? "rgba(255,255,255,0.88)" : "rgba(255,255,255,0.74)");
    grad.addColorStop(1, strong ? "rgba(255,255,255,0.66)" : "rgba(255,255,255,0.52)");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = strong ? "rgba(24,24,27,0.14)" : "rgba(24,24,27,0.09)";
    ctx.lineWidth = strong ? 2 : 1.5;
    ctx.stroke();
    ctx.restore();
    return;
  }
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

function drawReceiptPaperPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  toothW = 22,
  toothH = 12
) {
  const count = Math.max(8, Math.floor(w / toothW));
  const step = w / count;

  ctx.beginPath();
  ctx.moveTo(x, y + toothH);
  // Top serrated edge
  for (let i = 0; i < count; i++) {
    ctx.lineTo(x + step * (i + 0.5), y);
    ctx.lineTo(x + step * (i + 1), y + toothH);
  }
  // Right edge
  ctx.lineTo(x + w, y + h - toothH);
  // Bottom serrated edge
  for (let i = count; i > 0; i--) {
    ctx.lineTo(x + step * (i - 0.5), y + h);
    ctx.lineTo(x + step * (i - 1), y + h - toothH);
  }
  ctx.closePath();
}

function drawReceiptCard(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  payload: ShareCardPayload,
  opts: Required<ShareCardOptions>,
  heroImg: HTMLImageElement | null,
  fontSans: string
) {
  const isWide = opts.aspect === "wide";
  const isStory = opts.aspect === "story";
  const padX = isWide ? 48 : 34;
  const padY = isWide ? 22 : isStory ? 44 : 28;
  const cardW = W - padX * 2;
  const cardH = H - padY * 2;
  const toothW = isWide ? 20 : 26;
  const toothH = isWide ? 10 : 14;

  // Serrated thermal paper sheet with soft warm table shadow
  ctx.save();
  ctx.shadowColor = "rgba(62, 48, 34, 0.24)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  drawReceiptPaperPath(ctx, padX, padY, cardW, cardH, toothW, toothH);
  const paperGrad = ctx.createLinearGradient(padX, padY, padX, padY + cardH);
  paperGrad.addColorStop(0, "#fdfbf6");
  paperGrad.addColorStop(0.5, "#f9f6ee");
  paperGrad.addColorStop(1, "#f3eee2");
  ctx.fillStyle = paperGrad;
  ctx.fill();
  ctx.restore();

  const innerX = padX + (isWide ? 52 : 58);
  const innerW = cardW - (isWide ? 104 : 116);
  let y = padY + (isWide ? 36 : 54);

  const drawDivider = (py: number, double = false) => {
    ctx.save();
    ctx.strokeStyle = "rgba(39, 39, 42, 0.35)";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(innerX, py);
    ctx.lineTo(innerX + innerW, py);
    ctx.stroke();
    if (double) {
      ctx.beginPath();
      ctx.moveTo(innerX, py + 6);
      ctx.lineTo(innerX + innerW, py + 6);
      ctx.stroke();
    }
    ctx.restore();
  };

  // Store Header
  ctx.fillStyle = "#18181b";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.font = `800 ${isWide ? 26 : 36}px ${FONT_MONO}`;
  ctx.fillText("SOUNDAY RECORDS", W / 2, y);
  y += isWide ? 34 : 46;

  ctx.fillStyle = "#71717a";
  ctx.font = `600 ${isWide ? 13 : 16}px ${FONT_MONO}`;
  ctx.fillText("★  DAILY SOUND RECEIPT  ★", W / 2, y);
  y += isWide ? 26 : 32;

  const metaParts: string[] = [];
  if (opts.showDate) metaParts.push(payload.dateLabel || payload.title);
  if (opts.showUsername) metaParts.push(`@${payload.username || "music-lover"}`);
  if (metaParts.length > 0) {
    ctx.fillStyle = "#52525b";
    ctx.font = `600 ${isWide ? 15 : 19}px ${FONT_MONO}`;
    ctx.fillText(metaParts.join("   ·   "), W / 2, y);
    y += isWide ? 28 : 38;
  }

  drawDivider(y, true);
  y += isWide ? 22 : 28;

  const featured = payload.songs[0] ?? null;
  const footerH = isWide ? 104 : isStory ? 196 : 168;
  const footerY = padY + cardH - footerH;

  if (payload.mode === "single" && featured) {
    if (isWide) {
      // Wide single: Left monochrome thermal artwork, right details + memo
      const artSize = Math.min(220, footerY - y - 24);
      if (heroImg && artSize > 100) {
        ctx.save();
        ctx.filter = "grayscale(100%) contrast(118%) brightness(102%)";
        drawCoverImage(ctx, heroImg, innerX, y + 6, artSize, artSize, 8);
        ctx.restore();
        ctx.strokeStyle = "rgba(24,24,27,0.28)";
        ctx.lineWidth = 2;
        drawRoundedRect(ctx, innerX, y + 6, artSize, artSize, 8);
        ctx.stroke();
      }
      const tx = heroImg ? innerX + artSize + 34 : innerX;
      const tw = heroImg ? innerW - artSize - 34 : innerW;
      let ty = y + 8;

      ctx.textAlign = "left";
      ctx.fillStyle = "#71717a";
      ctx.font = `700 14px ${FONT_MONO}`;
      ctx.fillText("ITEM 01 / TRACK", tx, ty);
      ty += 24;

      ctx.fillStyle = "#18181b";
      ctx.font = `800 30px ${fontSans}`;
      wrapText(ctx, featured.title, tw, 2).forEach((line) => {
        ctx.fillText(line, tx, ty);
        ty += 38;
      });

      ctx.fillStyle = "#52525b";
      ctx.font = `600 19px ${fontSans}`;
      ctx.fillText(truncateText(ctx, featured.artist || "Unknown Artist", tw), tx, ty + 2);
      ty += 32;

      if (opts.showRating && featured.rating) {
        ctx.fillStyle = "#18181b";
        ctx.font = `700 20px ${FONT_MONO}`;
        ctx.fillText(
          `RATING: ${"★".repeat(featured.rating)}${"☆".repeat(5 - featured.rating)}`,
          tx,
          ty + 2
        );
        ty += 32;
      }

      if (opts.showMemo && featured.memo && ty + 26 < footerY) {
        ctx.fillStyle = "#3f3f46";
        ctx.font = `500 16px ${fontSans}`;
        wrapText(ctx, `NOTE: ${featured.memo}`, tw, 3).forEach((line, i) => {
          ctx.fillText(line, tx, ty + 4 + i * 24);
        });
      }
    } else {
      // Portrait / Story single: Centered monochrome thermal artwork + structured receipt details
      if (heroImg) {
        const artSize = isStory ? 440 : 320;
        const artX = (W - artSize) / 2;
        ctx.save();
        ctx.filter = "grayscale(100%) contrast(118%) brightness(102%)";
        drawCoverImage(ctx, heroImg, artX, y + 6, artSize, artSize, 10);
        ctx.restore();
        ctx.strokeStyle = "rgba(24,24,27,0.3)";
        ctx.lineWidth = 2;
        drawRoundedRect(ctx, artX, y + 6, artSize, artSize, 10);
        ctx.stroke();
        y += artSize + (isStory ? 38 : 28);
        drawDivider(y);
        y += isStory ? 28 : 22;
      }

      ctx.textAlign = "left";
      ctx.fillStyle = "#71717a";
      ctx.font = `700 16px ${FONT_MONO}`;
      ctx.fillText("QTY  01  ·  TRACK", innerX, y);
      if (opts.showRating && featured.rating) {
        ctx.textAlign = "right";
        ctx.fillStyle = "#18181b";
        ctx.font = `700 22px ${FONT_MONO}`;
        ctx.fillText("★".repeat(featured.rating) + "☆".repeat(5 - featured.rating), innerX + innerW, y - 2);
      }
      y += 32;

      ctx.textAlign = "left";
      ctx.fillStyle = "#18181b";
      ctx.font = `800 ${isStory ? 44 : 36}px ${fontSans}`;
      wrapText(ctx, featured.title, innerW, 2).forEach((line) => {
        ctx.fillText(line, innerX, y);
        y += isStory ? 54 : 44;
      });

      ctx.fillStyle = "#52525b";
      ctx.font = `600 ${isStory ? 26 : 22}px ${fontSans}`;
      ctx.fillText(truncateText(ctx, featured.artist || "Unknown Artist", innerW), innerX, y + 4);
      y += isStory ? 48 : 38;

      if (opts.showMemo && featured.memo && y + 60 < footerY) {
        drawDivider(y);
        y += 22;
        ctx.fillStyle = "#71717a";
        ctx.font = `700 15px ${FONT_MONO}`;
        ctx.fillText("LISTENER NOTE:", innerX, y);
        y += 28;
        ctx.fillStyle = "#27272a";
        ctx.font = `500 ${isStory ? 24 : 20}px ${fontSans}`;
        wrapText(ctx, featured.memo, innerW, isStory ? 5 : 3).forEach((line, i) => {
          ctx.fillText(line, innerX, y + i * (isStory ? 34 : 28));
        });
      }
    }
  } else {
    // Day / Month itemized receipt
    ctx.fillStyle = "#71717a";
    ctx.font = `700 ${isWide ? 14 : 17}px ${FONT_MONO}`;
    ctx.textAlign = "left";
    ctx.fillText("NO.  TRACK / ARTIST", innerX, y);
    if (opts.showRating) {
      ctx.textAlign = "right";
      ctx.fillText("RATING", innerX + innerW, y);
    }
    y += isWide ? 24 : 32;
    drawDivider(y);
    y += isWide ? 18 : 24;

    const maxRows = isWide ? 6 : isStory ? 11 : 8;
    const displayed = payload.songs.slice(0, maxRows);
    const availableH = Math.max(180, footerY - y - 34);
    const rowHeight = Math.min(isWide ? 44 : isStory ? 92 : 76, availableH / Math.max(1, displayed.length));

    displayed.forEach((song, idx) => {
      const num = String(idx + 1).padStart(2, "0");
      ctx.textAlign = "left";
      ctx.fillStyle = "#18181b";
      ctx.font = `700 ${isWide ? 22 : 28}px ${fontSans}`;
      const titleStr = truncateText(
        ctx,
        `${num}  ${song.title}`,
        innerW - (opts.showRating ? 170 : 20)
      );
      ctx.fillText(titleStr, innerX, y);

      if (opts.showRating) {
        ctx.textAlign = "right";
        ctx.fillStyle = "#18181b";
        ctx.font = `700 ${isWide ? 19 : 24}px ${FONT_MONO}`;
        ctx.fillText(song.rating ? "★".repeat(song.rating) : "-----", innerX + innerW, y + 2);
      }

      if (!isWide) {
        ctx.textAlign = "left";
        ctx.fillStyle = "#71717a";
        ctx.font = `500 21px ${fontSans}`;
        ctx.fillText(
          truncateText(ctx, `     ${song.artist || "Unknown Artist"}`, innerW - 150),
          innerX,
          y + 36
        );
      }

      y += rowHeight;
    });

    if (payload.songs.length > maxRows) {
      ctx.textAlign = "center";
      ctx.fillStyle = "#71717a";
      ctx.font = `600 17px ${FONT_MONO}`;
      ctx.fillText(`+ ${payload.songs.length - maxRows} MORE TRACKS`, W / 2, y + 4);
    }
  }

  // Receipt Summary & Barcode Footer
  drawDivider(footerY, true);

  const rated = payload.songs.filter((s) => typeof s.rating === "number");
  const avgStr =
    rated.length > 0
      ? (rated.reduce((sum, s) => sum + (s.rating ?? 0), 0) / rated.length).toFixed(1)
      : "—";

  ctx.textAlign = "left";
  ctx.fillStyle = "#18181b";
  ctx.font = `700 ${isWide ? 17 : 22}px ${FONT_MONO}`;
  ctx.fillText(`TOTAL: ${payload.songs.length} TRACKS`, innerX, footerY + 20);
  ctx.textAlign = "right";
  ctx.fillText(`AVG ★${avgStr}`, innerX + innerW, footerY + 20);

  // Realistic variable-width barcode
  const barY = footerY + (isWide ? 48 : 60);
  const barH = isWide ? 24 : 44;
  const barCount = 52;
  const barTotalW = isWide ? 260 : 340;
  const barStart = W / 2 - barTotalW / 2;
  const unit = barTotalW / barCount;
  ctx.fillStyle = "#18181b";
  for (let i = 0; i < barCount; i++) {
    const hash = (i * 19 + payload.title.length * 7 + 5) % 7;
    if (hash === 0 || hash === 3) continue;
    const bw = hash === 1 || hash === 5 ? unit * 0.85 : unit * 0.45;
    ctx.fillRect(barStart + i * unit, barY, Math.max(1.5, bw), barH);
  }

  if (!isWide) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#71717a";
    ctx.font = `600 16px ${FONT_MONO}`;
    ctx.fillText("THANK YOU FOR LISTENING ♪", W / 2, barY + barH + 18);
  }
}

function drawVinylDisc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  labelColor: string
) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.65)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = "#121214";
  ctx.fill();
  ctx.restore();

  ctx.save();
  // Grooves
  for (const ratio of [0.94, 0.86, 0.78, 0.7, 0.62, 0.54, 0.46]) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius * ratio, 0, Math.PI * 2);
    ctx.strokeStyle =
      ratio === 0.86 || ratio === 0.62
        ? "rgba(255,255,255,0.10)"
        : "rgba(255,255,255,0.05)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Subtle diagonal sheen
  const sheen = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
  sheen.addColorStop(0, "rgba(255,255,255,0.08)");
  sheen.addColorStop(0.5, "rgba(255,255,255,0)");
  sheen.addColorStop(1, "rgba(255,255,255,0.06)");
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = sheen;
  ctx.fill();

  // Center label
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.34, 0, Math.PI * 2);
  ctx.fillStyle = labelColor;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Spindle hole
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.08, 0, Math.PI * 2);
  ctx.fillStyle = "#14100d";
  ctx.fill();
  ctx.restore();
}

function drawVinylCard(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  payload: ShareCardPayload,
  opts: Required<ShareCardOptions>,
  imageMap: Map<string, HTMLImageElement>,
  heroImg: HTMLImageElement | null,
  palette: ExtractedPalette,
  fontSans: string
) {
  const isWide = opts.aspect === "wide";
  const isStory = opts.aspect === "story";
  const pad = isWide ? 60 : 76;
  const topSafe = isStory ? 132 : isWide ? 50 : 68;
  const bottomSafe = isStory ? 116 : isWide ? 44 : 58;
  const featured = payload.songs[0] ?? null;

  // Warm gold double border
  ctx.save();
  drawRoundedRect(ctx, 26, 26, W - 52, H - 52, 24);
  ctx.strokeStyle = "rgba(245, 198, 130, 0.28)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // Top liner-notes header
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = "#f5d0a0";
  ctx.font = `700 ${isWide ? 18 : 22}px ${FONT_MONO}`;
  const sideLabel =
    payload.mode === "single"
      ? "SIDE A  ·  33 RPM"
      : payload.mode === "day"
      ? `SIDE A  ·  ${payload.songs.length} TRACKS`
      : "ARCHIVE LP  ·  MONTHLY";
  ctx.fillText(sideLabel, pad, topSafe);

  if (opts.showDate && payload.dateLabel) {
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(247, 239, 228, 0.65)";
    ctx.fillText(payload.dateLabel, W - pad, topSafe);
  }

  // Divider line
  ctx.strokeStyle = "rgba(245, 198, 130, 0.22)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad, topSafe + 28);
  ctx.lineTo(W - pad, topSafe + 28);
  ctx.stroke();

  if (isWide) {
    // Wide: Left sleeve + vinyl peeking right; Right track info / list
    const sleeveSize = 330;
    const sleeveX = pad;
    const sleeveY = 148;
    const discR = sleeveSize * 0.46;
    drawVinylDisc(
      ctx,
      sleeveX + sleeveSize * 0.92,
      sleeveY + sleeveSize / 2,
      discR,
      palette.primary
    );
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.65)";
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 12;
    if (heroImg) {
      drawCoverImage(ctx, heroImg, sleeveX, sleeveY, sleeveSize, sleeveSize, 12);
    } else {
      drawVinylFallback(ctx, sleeveX, sleeveY, sleeveSize, 12, palette);
    }
    ctx.restore();
    ctx.strokeStyle = "rgba(245, 198, 130, 0.35)";
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, sleeveX, sleeveY, sleeveSize, sleeveSize, 12);
    ctx.stroke();

    const textX = sleeveX + sleeveSize + discR * 0.65 + 36;
    const maxW = W - textX - pad;
    let ty = sleeveY + 20;
    ctx.textAlign = "left";

    if (payload.mode === "single" && featured) {
      ctx.fillStyle = "#f7efe4";
      ctx.font = `700 44px ${fontSans}`;
      wrapText(ctx, featured.title, maxW, 2).forEach((line) => {
        ctx.fillText(line, textX, ty);
        ty += 54;
      });
      ctx.fillStyle = "rgba(247, 239, 228, 0.72)";
      ctx.font = `500 24px ${fontSans}`;
      ctx.fillText(truncateText(ctx, featured.artist || "Unknown Artist", maxW), textX, ty + 6);
      ty += 48;
      if (opts.showRating && featured.rating) {
        ctx.fillStyle = "#f59e0b";
        ctx.font = `700 26px ${fontSans}`;
        ctx.fillText("★".repeat(featured.rating) + "☆".repeat(5 - featured.rating), textX, ty);
        ty += 46;
      }
      if (opts.showMemo && featured.memo) {
        ctx.fillStyle = "rgba(247, 239, 228, 0.86)";
        ctx.font = `400 20px ${fontSans}`;
        wrapText(ctx, `「${featured.memo}」`, maxW, 4).forEach((line, i) => {
          ctx.fillText(line, textX, ty + i * 30);
        });
      }
    } else {
      ctx.fillStyle = "#f7efe4";
      ctx.font = `700 36px ${fontSans}`;
      ctx.fillText(truncateText(ctx, payload.title, maxW), textX, ty);
      ty += 52;
      payload.songs.slice(0, 6).forEach((s, i) => {
        ctx.fillStyle = "#f5d0a0";
        ctx.font = `700 20px ${FONT_MONO}`;
        ctx.fillText(String(i + 1).padStart(2, "0"), textX, ty);
        ctx.fillStyle = "#f7efe4";
        ctx.font = `600 24px ${fontSans}`;
        ctx.fillText(truncateText(ctx, s.title, maxW - 50), textX + 40, ty);
        ty += 46;
      });
    }
  } else {
    // Portrait & Story
    const sleeveSize =
      payload.mode === "single"
        ? isStory
          ? 560
          : 460
        : isStory
        ? 380
        : 310;
    const discR = sleeveSize * 0.46;
    const totalW = sleeveSize + discR * 0.76;
    const sleeveX = (W - totalW) / 2;
    const sleeveY = topSafe + (isStory ? 96 : 64);

    // Peeking vinyl disc
    drawVinylDisc(
      ctx,
      sleeveX + sleeveSize * 0.9,
      sleeveY + sleeveSize / 2,
      discR,
      palette.primary
    );

    // Sleeve cover
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.7)";
    ctx.shadowBlur = 44;
    ctx.shadowOffsetY = 18;
    if (heroImg) {
      drawCoverImage(ctx, heroImg, sleeveX, sleeveY, sleeveSize, sleeveSize, 14);
    } else {
      drawVinylFallback(ctx, sleeveX, sleeveY, sleeveSize, 14, palette);
    }
    ctx.restore();
    ctx.strokeStyle = "rgba(245, 198, 130, 0.36)";
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, sleeveX, sleeveY, sleeveSize, sleeveSize, 14);
    ctx.stroke();

    let y = sleeveY + sleeveSize + (isStory ? 74 : 52);
    const maxW = W - pad * 2;
    ctx.textAlign = "left";

    if (payload.mode === "single" && featured) {
      ctx.fillStyle = "#f7efe4";
      ctx.font = `700 ${isStory ? 60 : 50}px ${fontSans}`;
      wrapText(ctx, featured.title, maxW, 2).forEach((line) => {
        ctx.fillText(line, pad, y);
        y += isStory ? 72 : 60;
      });

      ctx.fillStyle = "rgba(247, 239, 228, 0.72)";
      ctx.font = `500 ${isStory ? 32 : 26}px ${fontSans}`;
      ctx.fillText(truncateText(ctx, featured.artist || "Unknown Artist", maxW), pad, y + 6);
      y += isStory ? 62 : 48;

      if (opts.showRating && featured.rating) {
        ctx.fillStyle = "#f59e0b";
        ctx.font = `700 ${isStory ? 34 : 28}px ${fontSans}`;
        ctx.fillText("★".repeat(featured.rating) + "☆".repeat(5 - featured.rating), pad, y);
        y += isStory ? 56 : 44;
      }

      if (opts.showMemo && featured.memo) {
        const boxH = Math.min(isStory ? 260 : 170, H - y - bottomSafe - 48);
        if (boxH >= 80) {
          ctx.save();
          drawRoundedRect(ctx, pad, y, maxW, boxH, 18);
          ctx.fillStyle = "rgba(254, 243, 199, 0.07)";
          ctx.fill();
          ctx.strokeStyle = "rgba(245, 198, 130, 0.24)";
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = "rgba(247, 239, 228, 0.9)";
          ctx.font = `400 ${isStory ? 28 : 23}px ${fontSans}`;
          wrapText(ctx, `「${featured.memo}」`, maxW - 56, isStory ? 5 : 3).forEach(
            (line, i) => {
              ctx.fillText(line, pad + 28, y + 40 + i * (isStory ? 40 : 32));
            }
          );
        }
      }
    } else {
      // Day / Month tracklist styled like LP back cover
      ctx.fillStyle = "#f5d0a0";
      ctx.font = `700 20px ${FONT_MONO}`;
      ctx.fillText("TRACKLIST", pad, y);
      y += 38;
      ctx.fillStyle = "#f7efe4";
      ctx.font = `700 ${isStory ? 44 : 38}px ${fontSans}`;
      ctx.fillText(truncateText(ctx, payload.title, maxW), pad, y);
      y += isStory ? 66 : 54;

      const maxRows = isStory ? 8 : 5;
      const rowH = isStory ? 92 : 82;
      payload.songs.slice(0, maxRows).forEach((s, idx) => {
        ctx.strokeStyle = "rgba(245, 198, 130, 0.16)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pad, y - 16);
        ctx.lineTo(W - pad, y - 16);
        ctx.stroke();

        const thumb = s.artwork_url ? imageMap.get(s.artwork_url) ?? null : null;
        if (thumb) {
          drawCoverImage(ctx, thumb, pad, y - 4, 58, 58, 8);
        } else {
          drawVinylFallback(ctx, pad, y - 4, 58, 8, palette);
        }

        ctx.textAlign = "left";
        ctx.fillStyle = "#f5d0a0";
        ctx.font = `700 22px ${FONT_MONO}`;
        ctx.fillText(String(idx + 1).padStart(2, "0"), pad + 74, y + 10);

        ctx.fillStyle = "#f7efe4";
        ctx.font = `700 31px ${fontSans}`;
        ctx.fillText(truncateText(ctx, s.title, maxW - 220), pad + 118, y + 10);

        ctx.fillStyle = "rgba(247, 239, 228, 0.68)";
        ctx.font = `500 22px ${fontSans}`;
        ctx.fillText(truncateText(ctx, s.artist || "—", maxW - 220), pad + 118, y + 46);

        if (opts.showRating && s.rating) {
          ctx.textAlign = "right";
          ctx.fillStyle = "#f59e0b";
          ctx.font = `700 25px ${FONT_MONO}`;
          ctx.fillText(`★${s.rating}`, W - pad, y + 24);
        }
        y += rowH;
      });
    }
  }

  // Footer
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(245, 198, 130, 0.65)";
  ctx.font = `600 ${isWide ? 16 : 20}px ${FONT_MONO}`;
  ctx.fillText("SOUNDAY RECORD ARCHIVE", pad, H - bottomSafe);
  if (opts.showUsername) {
    ctx.textAlign = "right";
    ctx.fillStyle = "#f5d0a0";
    ctx.fillText(`@${payload.username || "music-lover"}`, W - pad, H - bottomSafe);
  }
}

function drawHandheldControls(
  ctx: CanvasRenderingContext2D,
  dcx: number,
  dcy: number,
  dpadArmL: number,
  dpadArmW: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  btnR: number,
  embossColor: string
) {
  const ink = "#27222b";

  // ---- Chubby Deformed D-Pad ----
  ctx.save();
  // Soft toy dish behind D-Pad
  ctx.beginPath();
  ctx.arc(dcx, dcy, dpadArmL * 1.18, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(39, 34, 43, 0.09)";
  ctx.fill();

  // Hard offset toy shadow
  ctx.fillStyle = "rgba(39, 34, 43, 0.28)";
  drawRoundedRect(ctx, dcx - dpadArmW / 2, dcy - dpadArmL + 8, dpadArmW, dpadArmL * 2, 16);
  ctx.fill();
  drawRoundedRect(ctx, dcx - dpadArmL, dcy - dpadArmW / 2 + 8, dpadArmL * 2, dpadArmW, 16);
  ctx.fill();

  // Main chubby cross with crisp dark outline
  ctx.fillStyle = "#3a3644";
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4.5;
  drawRoundedRect(ctx, dcx - dpadArmW / 2, dcy - dpadArmL, dpadArmW, dpadArmL * 2, 16);
  ctx.fill();
  ctx.stroke();
  drawRoundedRect(ctx, dcx - dpadArmL, dcy - dpadArmW / 2, dpadArmL * 2, dpadArmW, 16);
  ctx.fill();
  ctx.stroke();

  // Seamless interior fill
  ctx.fillStyle = "#3a3644";
  ctx.fillRect(dcx - dpadArmW / 2 + 3, dcy - dpadArmW / 2 + 3, dpadArmW - 6, dpadArmW - 6);

  // Cute center dot highlight
  ctx.beginPath();
  ctx.arc(dcx, dcy, dpadArmW * 0.24, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.fill();
  ctx.restore();

  // ---- Candy-Pop Round B & A Buttons ----
  for (const [cx, cy, label, fill] of [
    [bx, by, "B", "#fbbf24"],
    [ax, ay, "A", "#fb7185"],
  ] as const) {
    ctx.save();
    // Hard offset shadow
    ctx.beginPath();
    ctx.arc(cx, cy + 7, btnR, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(39, 34, 43, 0.28)";
    ctx.fill();

    // Candy button body with crisp dark outline
    ctx.beginPath();
    ctx.arc(cx, cy, btnR, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.5;
    ctx.stroke();

    // Cute white glossy jelly dot
    ctx.beginPath();
    ctx.ellipse(
      cx - btnR * 0.28,
      cy - btnR * 0.3,
      btnR * 0.24,
      btnR * 0.14,
      -0.5,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.fill();

    // Button letter inside/under
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = embossColor;
    ctx.font = `800 ${Math.round(btnR * 0.52)}px ${FONT_MONO}`;
    ctx.fillText(label, cx, cy + btnR + 10);
    ctx.restore();
  }
}

function drawGameCard(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  payload: ShareCardPayload,
  opts: Required<ShareCardOptions>,
  imageMap: Map<string, HTMLImageElement>,
  heroImg: HTMLImageElement | null,
  palette: ExtractedPalette,
  fontSans: string
) {
  const isWide = opts.aspect === "wide";
  const isStory = opts.aspect === "story";
  const featured = payload.songs[0] ?? null;

  // Embossed ink color on console shell
  const embossColor = opts.useAutoColor
    ? "rgba(255, 255, 255, 0.78)"
    : "rgba(38, 43, 82, 0.78)";
  const embossSub = opts.useAutoColor
    ? "rgba(255, 255, 255, 0.55)"
    : "rgba(38, 43, 82, 0.52)";

  // Screen bezel geometry: Vertical (Game Boy) vs Horizontal (GBA)
  const bezelX = isWide ? 210 : 56;
  const bezelY = isWide ? 36 : isStory ? 96 : 56;
  const bezelW = isWide ? W - 420 : W - 112;
  const bezelH = isWide ? H - 72 : isStory ? 1140 : 790;

  // Outer Deformed Toy Bezel with crisp dark outline
  ctx.save();
  ctx.fillStyle = "rgba(39, 34, 43, 0.22)";
  drawRoundedRect(ctx, bezelX, bezelY + 10, bezelW, bezelH, isWide ? 44 : 48);
  ctx.fill();

  drawRoundedRect(ctx, bezelX, bezelY, bezelW, bezelH, isWide ? 44 : 48);
  ctx.fillStyle = "#343242";
  ctx.fill();
  ctx.strokeStyle = "#221e28";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();

  // Cute toy header text on bezel
  const topLineY = bezelY + (isWide ? 24 : 30);
  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.font = `700 ${isWide ? 12 : 14}px ${FONT_MONO}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("✦  SOUNDAY POCKET  ✦", bezelX + bezelW / 2, topLineY);
  ctx.restore();

  // Glowing Red BATTERY LED on left bezel
  const ledX = bezelX + (isWide ? 28 : 34);
  const ledY = bezelY + bezelH * 0.34;
  ctx.save();
  ctx.shadowColor = "#ef4444";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#ef4444";
  ctx.beginPath();
  ctx.arc(ledX, ledY, isWide ? 6 : 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.font = `700 ${isWide ? 9 : 11}px ${FONT_MONO}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText("PWR", ledX, ledY + 12);
  ctx.restore();

  // Inner LCD Screen Geometry
  const scrX = bezelX + (isWide ? 56 : 68);
  const scrY = bezelY + (isWide ? 46 : 58);
  const scrW = bezelW - (isWide ? 112 : 136);
  const scrH = bezelH - (isWide ? 74 : 96);

  // LCD Screen Base (Backlit Retro Color LCD)
  ctx.save();
  drawRoundedRect(ctx, scrX, scrY, scrW, scrH, 10);
  const lcdGrad = ctx.createLinearGradient(scrX, scrY, scrX, scrY + scrH);
  lcdGrad.addColorStop(0, "#10221c");
  lcdGrad.addColorStop(1, "#0b1815");
  ctx.fillStyle = lcdGrad;
  ctx.fill();
  ctx.clip();

  // Subtle LCD pixel grid inside screen
  ctx.fillStyle = "rgba(134, 239, 172, 0.035)";
  for (let y = scrY; y < scrY + scrH; y += 5) {
    ctx.fillRect(scrX, y, scrW, 2);
  }

  const lcdAccent = "#4ade80";
  const lcdBright = "#ecfdf5";
  const lcdMuted = "rgba(167, 243, 208, 0.72)";
  const padIn = isWide ? 24 : 32;

  // LCD Top HUD Bar
  const hudY = scrY + (isWide ? 22 : 28);
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = lcdAccent;
  ctx.font = `700 ${isWide ? 15 : 19}px ${FONT_MONO}`;
  const scoreVal = String(
    payload.songs.length * 1000 +
      payload.songs.reduce((acc, s) => acc + (s.rating ?? 3) * 120, 0)
  ).padStart(6, "0");
  ctx.fillText(`▶ 1UP  ${scoreVal}`, scrX + padIn, hudY);

  if (opts.showDate && payload.dateLabel) {
    ctx.textAlign = "right";
    ctx.fillStyle = lcdMuted;
    ctx.font = `700 ${isWide ? 14 : 18}px ${FONT_MONO}`;
    ctx.fillText(payload.dateLabel, scrX + scrW - padIn, hudY);
  }

  ctx.fillStyle = "rgba(74, 222, 128, 0.45)";
  ctx.fillRect(scrX + padIn, hudY + 18, scrW - padIn * 2, 2);

  // ---- LCD Content by Mode ----
  if (payload.mode === "single" && featured) {
    const hearts = featured.rating
      ? "♥".repeat(featured.rating) + "♡".repeat(5 - featured.rating)
      : "♡♡♡♡♡";

    if (isWide) {
      const artSize = Math.min(240, scrH - 120);
      const artX = scrX + padIn;
      const artY = hudY + 40;
      if (heroImg) {
        drawCoverImage(ctx, heroImg, artX, artY, artSize, artSize, 0);
      } else {
        drawVinylFallback(ctx, artX, artY, artSize, 0, palette);
      }
      ctx.strokeStyle = lcdAccent;
      ctx.lineWidth = 3;
      ctx.strokeRect(artX, artY, artSize, artSize);

      const tx = artX + artSize + 28;
      const tw = scrX + scrW - padIn - tx;
      let ty = artY + 20;
      ctx.textAlign = "left";
      ctx.fillStyle = lcdBright;
      ctx.font = `700 32px ${fontSans}`;
      wrapText(ctx, featured.title, tw, 2).forEach((line) => {
        ctx.fillText(line, tx, ty);
        ty += 40;
      });
      ctx.fillStyle = lcdMuted;
      ctx.font = `500 19px ${fontSans}`;
      ctx.fillText(truncateText(ctx, featured.artist || "UNKNOWN", tw), tx, ty + 4);
      ty += 36;
      if (opts.showRating) {
        ctx.fillStyle = "#fb7185";
        ctx.font = `700 22px ${FONT_MONO}`;
        ctx.fillText(`HP ${hearts}`, tx, ty);
        ty += 34;
      }
      if (opts.showMemo && featured.memo) {
        ctx.fillStyle = lcdBright;
        ctx.font = `400 17px ${fontSans}`;
        wrapText(ctx, `▸ ${featured.memo}`, tw, 3).forEach((line, i) => {
          ctx.fillText(line, tx, ty + 6 + i * 24);
        });
      }
    } else {
      // Portrait & Story LCD Screen
      const artSize = isStory ? 440 : 300;
      const artX = scrX + (scrW - artSize) / 2;
      const artY = hudY + (isStory ? 48 : 34);

      ctx.fillStyle = "rgba(74, 222, 128, 0.2)";
      ctx.fillRect(artX + 8, artY + 8, artSize, artSize);
      if (heroImg) {
        drawCoverImage(ctx, heroImg, artX, artY, artSize, artSize, 0);
      } else {
        drawVinylFallback(ctx, artX, artY, artSize, 0, palette);
      }
      ctx.strokeStyle = lcdAccent;
      ctx.lineWidth = 3;
      ctx.strokeRect(artX, artY, artSize, artSize);

      let cy = artY + artSize + (isStory ? 44 : 30);
      const cw = scrW - padIn * 2;
      ctx.textAlign = "left";
      ctx.fillStyle = lcdBright;
      ctx.font = `700 ${isStory ? 40 : 32}px ${fontSans}`;
      ctx.fillText(truncateText(ctx, featured.title, cw), scrX + padIn, cy);
      cy += isStory ? 48 : 38;

      ctx.fillStyle = lcdMuted;
      ctx.font = `500 ${isStory ? 24 : 20}px ${fontSans}`;
      ctx.fillText(truncateText(ctx, featured.artist || "UNKNOWN", cw), scrX + padIn, cy);
      cy += isStory ? 42 : 34;

      if (opts.showRating) {
        ctx.fillStyle = "#fb7185";
        ctx.font = `700 ${isStory ? 26 : 22}px ${FONT_MONO}`;
        ctx.fillText(`HP  ${hearts}`, scrX + padIn, cy);
        cy += isStory ? 40 : 32;
      }

      if (opts.showWaveform) {
        const segCount = 18;
        const gap = 6;
        const segW = (cw - gap * (segCount - 1)) / segCount;
        for (let i = 0; i < segCount; i++) {
          ctx.fillStyle = i < 12 ? lcdAccent : "rgba(74, 222, 128, 0.22)";
          ctx.fillRect(scrX + padIn + i * (segW + gap), cy, segW, 10);
        }
        cy += isStory ? 34 : 26;
      }

      if (opts.showMemo && featured.memo) {
        const boxH = Math.min(isStory ? 190 : 108, scrY + scrH - cy - 22);
        if (boxH >= 64) {
          ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
          ctx.fillRect(scrX + padIn, cy, cw, boxH);
          ctx.strokeStyle = lcdAccent;
          ctx.lineWidth = 2.5;
          ctx.strokeRect(scrX + padIn, cy, cw, boxH);
          ctx.fillStyle = lcdBright;
          ctx.font = `400 ${isStory ? 23 : 19}px ${fontSans}`;
          wrapText(ctx, featured.memo, cw - 36, isStory ? 4 : 2).forEach((line, i) => {
            ctx.fillText(line, scrX + padIn + 18, cy + 28 + i * (isStory ? 34 : 28));
          });
          ctx.textAlign = "right";
          ctx.fillStyle = lcdAccent;
          ctx.font = `700 18px ${FONT_MONO}`;
          ctx.fillText("▼", scrX + padIn + cw - 14, cy + boxH - 18);
        }
      }
    }
  } else if (payload.mode === "month" && !isWide) {
    // Monthly Save Data + 3x3 Pixel Collage inside LCD
    const cw = scrW - padIn * 2;
    let cy = hudY + 46;
    ctx.textAlign = "left";
    ctx.fillStyle = lcdBright;
    ctx.font = `700 ${isStory ? 38 : 30}px ${fontSans}`;
    ctx.fillText(truncateText(ctx, payload.title, cw), scrX + padIn, cy);
    cy += isStory ? 44 : 36;

    const daysCount = new Set(payload.songs.map((s) => s.listened_date)).size;
    ctx.fillStyle = lcdAccent;
    ctx.font = `700 ${isStory ? 20 : 17}px ${FONT_MONO}`;
    ctx.fillText(`TRACKS:${payload.songs.length}  DAYS:${daysCount}`, scrX + padIn, cy);
    cy += isStory ? 34 : 26;

    const collageSongs = [
      ...payload.songs.filter((s) => Boolean(s.artwork_url)),
      ...payload.songs.filter((s) => !s.artwork_url),
    ];
    const gridTotal = Math.min(cw, scrY + scrH - cy - 28);
    const gx = scrX + (scrW - gridTotal) / 2;
    const gap = 12;
    const cell = (gridTotal - gap * 2) / 3;
    for (let i = 0; i < 9; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const cx = gx + col * (cell + gap);
      const ry = cy + row * (cell + gap);
      const s = collageSongs[i];
      const img = s?.artwork_url ? imageMap.get(s.artwork_url) ?? null : null;
      if (img) {
        drawCoverImage(ctx, img, cx, ry, cell, cell, 0);
      } else {
        drawVinylFallback(ctx, cx, ry, cell, 0, palette);
      }
      ctx.strokeStyle = lcdAccent;
      ctx.lineWidth = 2;
      ctx.strokeRect(cx, ry, cell, cell);
    }
  } else {
    // Featured 1 Track Spotlight + Larger Readable Tracklist inside LCD
    const cw = scrW - padIn * 2;
    const restSongs = payload.songs.slice(1);

    if (isWide) {
      // Wide: Left featured big artwork + info, Right rest tracklist
      const artSize = Math.min(210, scrH - 170);
      const artX = scrX + padIn;
      const artY = hudY + 40;

      if (heroImg) {
        drawCoverImage(ctx, heroImg, artX, artY, artSize, artSize, 0);
      } else {
        drawVinylFallback(ctx, artX, artY, artSize, 0, palette);
      }
      ctx.strokeStyle = lcdAccent;
      ctx.lineWidth = 3;
      ctx.strokeRect(artX, artY, artSize, artSize);

      if (featured) {
        ctx.textAlign = "left";
        ctx.fillStyle = lcdAccent;
        ctx.font = `700 14px ${FONT_MONO}`;
        ctx.fillText("▶ PICK UP", artX, artY + artSize + 24);
        ctx.fillStyle = lcdBright;
        ctx.font = `700 22px ${fontSans}`;
        ctx.fillText(truncateText(ctx, featured.title, artSize + 10), artX, artY + artSize + 52);
        ctx.fillStyle = lcdMuted;
        ctx.font = `500 16px ${fontSans}`;
        ctx.fillText(truncateText(ctx, featured.artist || "—", artSize + 10), artX, artY + artSize + 78);
      }

      const listX = artX + artSize + 28;
      const listW = scrX + scrW - padIn - listX;
      let ly = hudY + 46;
      ctx.textAlign = "left";
      ctx.fillStyle = lcdBright;
      ctx.font = `700 24px ${fontSans}`;
      ctx.fillText(truncateText(ctx, payload.title, listW), listX, ly);
      ly += 38;

      const listItems = restSongs.length > 0 ? restSongs.slice(0, 5) : payload.songs.slice(0, 5);
      const rowH = Math.min(58, (scrY + scrH - ly - 16) / Math.max(1, listItems.length));
      listItems.forEach((s, idx) => {
        const thumbSize = 36;
        const thumb = s.artwork_url ? imageMap.get(s.artwork_url) ?? null : null;
        const ty = ly + (rowH - 8 - thumbSize) / 2;
        if (thumb) {
          drawCoverImage(ctx, thumb, listX, ty, thumbSize, thumbSize, 0);
        } else {
          drawVinylFallback(ctx, listX, ty, thumbSize, 0, palette);
        }
        ctx.textAlign = "left";
        ctx.fillStyle = lcdAccent;
        ctx.font = `700 17px ${FONT_MONO}`;
        ctx.fillText(String(idx + 2).padStart(2, "0"), listX + thumbSize + 14, ly + (rowH - 8) / 2);
        ctx.fillStyle = lcdBright;
        ctx.font = `700 21px ${fontSans}`;
        ctx.fillText(
          truncateText(ctx, s.title, listW - thumbSize - 110),
          listX + thumbSize + 48,
          ly + (rowH - 8) / 2
        );
        if (opts.showRating && s.rating) {
          ctx.textAlign = "right";
          ctx.fillStyle = "#fb7185";
          ctx.font = `700 17px ${FONT_MONO}`;
          ctx.fillText(`♥${s.rating}`, listX + listW, ly + (rowH - 8) / 2);
        }
        ly += rowH;
      });
    } else {
      // Portrait & Story: Big Featured Track Box on top + Readable Tracklist below
      let cy = hudY + (isStory ? 44 : 36);
      ctx.textAlign = "left";
      ctx.fillStyle = lcdBright;
      ctx.font = `700 ${isStory ? 34 : 28}px ${fontSans}`;
      ctx.fillText(truncateText(ctx, payload.title, cw), scrX + padIn, cy);
      cy += isStory ? 36 : 30;

      // Featured Track Spotlight Card
      if (featured) {
        const heroH = isStory ? 260 : 186;
        const heroArt = heroH - 36;
        ctx.fillStyle = "rgba(74, 222, 128, 0.14)";
        ctx.fillRect(scrX + padIn, cy, cw, heroH);
        ctx.strokeStyle = lcdAccent;
        ctx.lineWidth = 3;
        ctx.strokeRect(scrX + padIn, cy, cw, heroH);

        const artX = scrX + padIn + 18;
        const artY = cy + 18;
        if (heroImg) {
          drawCoverImage(ctx, heroImg, artX, artY, heroArt, heroArt, 0);
        } else {
          drawVinylFallback(ctx, artX, artY, heroArt, 0, palette);
        }
        ctx.strokeStyle = lcdAccent;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(artX, artY, heroArt, heroArt);

        const tx = artX + heroArt + 24;
        const tw = scrX + padIn + cw - tx - 18;
        ctx.textAlign = "left";
        ctx.fillStyle = lcdAccent;
        ctx.font = `700 ${isStory ? 18 : 15}px ${FONT_MONO}`;
        ctx.fillText("▶ PICK UP TRACK", tx, artY + (isStory ? 24 : 18));

        ctx.fillStyle = lcdBright;
        ctx.font = `700 ${isStory ? 34 : 28}px ${fontSans}`;
        let ty = artY + (isStory ? 72 : 56);
        wrapText(ctx, featured.title, tw, 2).forEach((line) => {
          ctx.fillText(line, tx, ty);
          ty += isStory ? 42 : 34;
        });

        ctx.fillStyle = lcdMuted;
        ctx.font = `500 ${isStory ? 22 : 19}px ${fontSans}`;
        ctx.fillText(truncateText(ctx, featured.artist || "UNKNOWN", tw), tx, ty + 4);

        if (opts.showRating && featured.rating) {
          ctx.fillStyle = "#fb7185";
          ctx.font = `700 ${isStory ? 24 : 20}px ${FONT_MONO}`;
          ctx.fillText(
            "♥".repeat(featured.rating) + "♡".repeat(5 - featured.rating),
            tx,
            cy + heroH - (isStory ? 28 : 22)
          );
        }

        cy += heroH + (isStory ? 28 : 20);
      }

      // Remaining tracks with larger, crisp typography
      const maxRows = isStory ? 6 : 4;
      const displayedRest = restSongs.slice(0, maxRows);
      const remainH = Math.max(120, scrY + scrH - cy - 18);
      const rowH = Math.min(
        isStory ? 96 : 84,
        remainH / Math.max(1, displayedRest.length)
      );

      displayedRest.forEach((s, idx) => {
        const thumbSize = isStory ? 60 : 52;
        const thumb = s.artwork_url ? imageMap.get(s.artwork_url) ?? null : null;
        const ty = cy + (rowH - 10 - thumbSize) / 2;

        ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
        ctx.fillRect(scrX + padIn, cy, cw, rowH - 10);
        ctx.strokeStyle = "rgba(74, 222, 128, 0.25)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(scrX + padIn, cy, cw, rowH - 10);

        if (thumb) {
          drawCoverImage(ctx, thumb, scrX + padIn + 10, ty, thumbSize, thumbSize, 0);
        } else {
          drawVinylFallback(ctx, scrX + padIn + 10, ty, thumbSize, 0, palette);
        }

        const midY = cy + (rowH - 10) / 2;
        ctx.textAlign = "left";
        ctx.fillStyle = lcdAccent;
        ctx.font = `700 ${isStory ? 20 : 18}px ${FONT_MONO}`;
        ctx.fillText(String(idx + 2).padStart(2, "0"), scrX + padIn + thumbSize + 22, midY);

        ctx.fillStyle = lcdBright;
        ctx.font = `700 ${isStory ? 28 : 25}px ${fontSans}`;
        ctx.fillText(
          truncateText(ctx, s.title, cw - thumbSize - 170),
          scrX + padIn + thumbSize + 60,
          midY - (isStory ? 12 : 10)
        );

        ctx.fillStyle = lcdMuted;
        ctx.font = `500 ${isStory ? 20 : 17}px ${fontSans}`;
        ctx.fillText(
          truncateText(ctx, s.artist || "—", cw - thumbSize - 170),
          scrX + padIn + thumbSize + 60,
          midY + (isStory ? 16 : 14)
        );

        if (opts.showRating && s.rating) {
          ctx.textAlign = "right";
          ctx.fillStyle = "#fb7185";
          ctx.font = `700 ${isStory ? 20 : 18}px ${FONT_MONO}`;
          ctx.fillText(`♥${s.rating}`, scrX + padIn + cw - 16, midY);
        }

        cy += rowH;
      });

      if (restSongs.length > maxRows) {
        ctx.textAlign = "center";
        ctx.fillStyle = lcdMuted;
        ctx.font = `700 18px ${FONT_MONO}`;
        ctx.fillText(`+ ${restSongs.length - maxRows} MORE TRACKS`, scrX + scrW / 2, cy + 12);
      }
    }
  }

  // Inner LCD bevel shadow
  ctx.strokeStyle = "rgba(0,0,0,0.65)";
  ctx.lineWidth = 6;
  drawRoundedRect(ctx, scrX, scrY, scrW, scrH, 10);
  ctx.stroke();
  ctx.restore();

  // ---- Console Brand Emboss & Physical Controls ----
  if (isWide) {
    // Horizontal GBA style controls: Left D-Pad, Right A/B + Speaker
    drawHandheldControls(
      ctx,
      105,
      H * 0.48,
      54,
      30,
      W - 72,
      H * 0.42,
      W - 142,
      H * 0.52,
      26,
      embossColor
    );

    // Speaker slits bottom-right
    ctx.save();
    for (let i = 0; i < 4; i++) {
      ctx.translate(0, 0);
      drawRoundedRect(ctx, W - 154 + i * 24, H - 86, 10, 42, 5);
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fill();
    }
    ctx.restore();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = embossColor;
    ctx.font = `italic 800 18px ${FONT_SANS}`;
    ctx.fillText("SOUNDAY ADVANCE", W / 2, H - 18);
  } else {
    // Vertical Game Boy style lower deck
    const logoY = bezelY + bezelH + (isStory ? 54 : 38);
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = embossColor;
    ctx.font = `italic 800 ${isStory ? 34 : 28}px ${FONT_SANS}`;
    ctx.fillText("SOUNDAY POCKET", bezelX + 8, logoY);

    if (opts.showUsername) {
      ctx.textAlign = "right";
      ctx.fillStyle = embossSub;
      ctx.font = `700 ${isStory ? 20 : 17}px ${FONT_MONO}`;
      ctx.fillText(`@${payload.username || "player1"}`, bezelX + bezelW - 8, logoY);
    }

    const ctrlY = logoY + (isStory ? 225 : 152);
    const dpadL = isStory ? 96 : 74;
    const dpadW = isStory ? 54 : 42;
    const btnR = isStory ? 44 : 34;

    drawHandheldControls(
      ctx,
      bezelX + (isStory ? 148 : 122),
      ctrlY,
      dpadL,
      dpadW,
      bezelX + bezelW - (isStory ? 84 : 74),
      ctrlY - (isStory ? 32 : 24),
      bezelX + bezelW - (isStory ? 204 : 168),
      ctrlY + (isStory ? 32 : 24),
      btnR,
      embossColor
    );

    // Tilted SELECT / START rubber pills
    const pillY = ctrlY + (isStory ? 200 : 138);
    for (const [offsetX, label] of [
      [isStory ? -78 : -64, "SELECT"],
      [isStory ? 78 : 64, "START"],
    ] as const) {
      ctx.save();
      ctx.translate(W / 2 + offsetX, pillY);
      ctx.rotate(-0.36);
      drawRoundedRect(ctx, -42, -10, 84, 20, 10);
      ctx.fillStyle = "#5b5f6b";
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.22)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillStyle = embossSub;
      ctx.font = `800 ${isStory ? 16 : 13}px ${FONT_MONO}`;
      ctx.fillText(label, W / 2 + offsetX, pillY + 24);
    }

    // Cute round dot speaker holes in bottom-right corner
    ctx.save();
    const spX = W - 156;
    const spY = H - (isStory ? 132 : 96);
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.beginPath();
        ctx.arc(spX + c * 26, spY + r * 26, 7, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(39, 34, 43, 0.34)";
        ctx.fill();
      }
    }
    ctx.restore();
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
    fontFamily: rawOptions.fontFamily || FONT_SANS,
    labels: rawOptions.labels ?? {
      statSongs: "聴いた曲数",
      statSongsValue: (count) => `${count} 曲`,
      statDays: "記録日数",
      statDaysValue: (count) => `${count} 日`,
      statAvg: "平均評価",
    },
  };
  const fontSans = opts.fontFamily;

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

  drawBackground(ctx, W, H, opts.theme, heroImg, palette, opts.useAutoColor);

  if (opts.theme === "receipt") {
    drawReceiptCard(
      ctx,
      W,
      H,
      { ...payload, songs: orderedSongs },
      opts,
      heroImg,
      fontSans
    );
    return;
  }

  if (opts.theme === "vinyl") {
    drawVinylCard(
      ctx,
      W,
      H,
      { ...payload, songs: orderedSongs },
      opts,
      imageMap,
      heroImg,
      palette,
      fontSans
    );
    return;
  }

  if (opts.theme === "game") {
    drawGameCard(
      ctx,
      W,
      H,
      { ...payload, songs: orderedSongs },
      opts,
      imageMap,
      heroImg,
      palette,
      fontSans
    );
    return;
  }

  const lightStyle: "frosted" | "cafe" | "soft_wave" | undefined =
    opts.theme === "frosted" ||
    opts.theme === "cafe" ||
    opts.theme === "soft_wave"
      ? opts.theme
      : undefined;
  const isLight = Boolean(lightStyle);

  const textPrimary =
    lightStyle === "cafe"
      ? "#5e412c"
      : isLight
      ? "#18181b"
      : "#ffffff";
  const textSecondary =
    lightStyle === "cafe"
      ? "rgba(94, 65, 44, 0.72)"
      : isLight
      ? "rgba(24, 24, 27, 0.64)"
      : "rgba(255,255,255,0.78)";
  const textMuted =
    lightStyle === "cafe"
      ? "rgba(94, 65, 44, 0.58)"
      : isLight
      ? "rgba(24, 24, 27, 0.54)"
      : "rgba(255,255,255,0.65)";
  const accentText =
    lightStyle === "cafe"
      ? opts.useAutoColor
        ? palette.primary
        : "#b4781f"
      : isLight
      ? palette.primary
      : palette.lightAccent;
  const starColor =
    lightStyle === "cafe"
      ? "#d4942a"
      : isLight
      ? "#d97706"
      : "#fbbf24";
  const outerBorder =
    lightStyle === "cafe"
      ? "rgba(107, 76, 53, 0.22)"
      : isLight
      ? palette.primaryRgba(0.24)
      : opts.theme === "liquid"
      ? "rgba(255,255,255,0.28)"
      : "rgba(255,255,255,0.14)";
  const badgeBg =
    lightStyle === "cafe"
      ? opts.useAutoColor
        ? palette.primaryRgba(0.22)
        : "rgba(242, 203, 99, 0.34)"
      : isLight
      ? palette.primaryRgba(0.18)
      : palette.primaryRgba(0.28);
  const badgeBorder =
    lightStyle === "cafe"
      ? "rgba(107, 76, 53, 0.22)"
      : isLight
      ? palette.primaryRgba(0.32)
      : "rgba(255,255,255,0.28)";
  const artBorder =
    lightStyle === "cafe"
      ? "rgba(107, 76, 53, 0.22)"
      : isLight
      ? "rgba(255, 255, 255, 0.9)"
      : "rgba(255,255,255,0.32)";

  const isWide = opts.aspect === "wide";
  const isStory = opts.aspect === "story";
  const pad = isWide ? 56 : 72;
  const topSafe = isStory ? 130 : isWide ? 52 : 66;
  const bottomSafe = isStory ? 120 : isWide ? 44 : 58;

  // Outer Liquid Glass specular border frame
  ctx.save();
  drawRoundedRect(ctx, 26, 26, W - 52, H - 52, 38);
  ctx.strokeStyle = outerBorder;
  ctx.lineWidth = opts.theme === "liquid" ? 2.5 : 1.5;
  ctx.stroke();
  ctx.restore();

  // Top Header Bar
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";

  const badgeLabel =
    payload.mode === "single"
      ? opts.theme === "wrapped"
        ? "NOW PLAYING · SOUNDAY"
        : "SOUNDAY · TRACK LOG"
      : payload.mode === "day"
      ? "SOUNDAY · TODAY'S TRACKS"
      : "SOUNDAY · MONTHLY RECAP";

  ctx.font = `700 ${isWide ? 17 : 22}px ${fontSans}`;
  const badgeW = ctx.measureText(badgeLabel).width + 38;
  drawRoundedRect(ctx, pad, topSafe - 4, badgeW, isWide ? 38 : 46, 999);
  ctx.fillStyle = badgeBg;
  ctx.fill();
  ctx.strokeStyle = badgeBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = textPrimary;
  ctx.fillText(badgeLabel, pad + 19, topSafe + (isWide ? 15 : 19));

  if (opts.showDate && payload.dateLabel) {
    ctx.textAlign = "right";
    ctx.fillStyle = textSecondary;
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
      ctx.fillStyle = textPrimary;
      ctx.font = `800 48px ${fontSans}`;
      wrapText(ctx, song.title, maxW, 2).forEach((line) => {
        ctx.fillText(line, textX, ty);
        ty += 58;
      });

      ctx.fillStyle = textSecondary;
      ctx.font = `600 26px ${fontSans}`;
      ctx.fillText(
        truncateText(ctx, song.artist || "Unknown Artist", maxW),
        textX,
        ty + 4
      );
      ty += 48;

      if (opts.showRating && song.rating) {
        ctx.fillStyle = starColor;
        ctx.font = `700 28px ${fontSans}`;
        ctx.fillText("★".repeat(song.rating) + "☆".repeat(5 - song.rating), textX, ty + 4);
        ty += 44;
      }

      if (opts.showWaveform) {
        drawWaveformBars(ctx, textX, ty + 4, maxW, 38, song.title, palette, isLight);
        ty += 56;
      }

      if (opts.showMemo && song.memo) {
        const boxH = Math.min(112, artY + artSize - ty);
        if (boxH >= 64) {
          drawGlassSurface(ctx, textX, ty, maxW, boxH, 20, false, lightStyle);
          ctx.fillStyle = textPrimary;
          ctx.font = `400 20px ${fontSans}`;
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
      ctx.shadowColor = isLight ? "rgba(0,0,0,0.18)" : palette.primaryRgba(0.5);
      ctx.shadowBlur = isLight ? 44 : 70;
      ctx.shadowOffsetY = isLight ? 18 : 26;
      if (heroImg) {
        drawCoverImage(ctx, heroImg, artX, artY, artSize, artSize, 38);
      } else {
        drawVinylFallback(ctx, artX, artY, artSize, 38, palette);
      }
      ctx.restore();

      // Specular glass border on artwork
      ctx.save();
      drawRoundedRect(ctx, artX, artY, artSize, artSize, 38);
      ctx.strokeStyle = artBorder;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      let ty = artY + artSize + (isStory ? 84 : 62);
      const maxW = W - pad * 2;

      ctx.textAlign = "left";
      ctx.fillStyle = textPrimary;
      ctx.font = `800 ${isStory ? 62 : 54}px ${fontSans}`;
      wrapText(ctx, song.title, maxW, 2).forEach((line) => {
        ctx.fillText(line, pad, ty);
        ty += isStory ? 74 : 64;
      });

      ctx.fillStyle = textSecondary;
      ctx.font = `600 ${isStory ? 34 : 28}px ${fontSans}`;
      ctx.fillText(
        truncateText(ctx, song.artist || "Unknown Artist", maxW),
        pad,
        ty + 6
      );
      ty += isStory ? 68 : 54;

      if (opts.showRating && song.rating) {
        ctx.fillStyle = starColor;
        ctx.font = `700 ${isStory ? 36 : 30}px ${fontSans}`;
        ctx.fillText(
          "★".repeat(song.rating) + "☆".repeat(5 - song.rating),
          pad,
          ty
        );
        ty += isStory ? 56 : 46;
      }

      if (opts.showWaveform) {
        drawWaveformBars(ctx, pad, ty, maxW, isStory ? 58 : 42, song.title, palette, isLight);
        ty += isStory ? 92 : 66;
      }

      if (opts.showMemo && song.memo) {
        const boxH = Math.min(isStory ? 240 : 155, H - ty - bottomSafe - 48);
        if (boxH >= 80) {
          drawGlassSurface(ctx, pad, ty, maxW, boxH, 26, opts.theme === "liquid", lightStyle);
          ctx.fillStyle = textPrimary;
          ctx.font = `400 ${isStory ? 28 : 23}px ${fontSans}`;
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

      const leftMaxW = artSize;

      ctx.fillStyle = textPrimary;
      fitFontSize(ctx, payload.title, leftMaxW, 38, 18, "800", fontSans);
      ctx.fillText(truncateText(ctx, payload.title, leftMaxW), pad, artY + artSize + 44);

      const tracksLabel = `${songs.length} TRACKS DISCOVERED`;
      ctx.fillStyle = accentText;
      fitFontSize(ctx, tracksLabel, leftMaxW, 20, 14, "700", FONT_MONO);
      ctx.fillText(truncateText(ctx, tracksLabel, leftMaxW), pad, artY + artSize + 84);

      if (opts.showWaveform) {
        drawWaveformBars(ctx, pad, artY + artSize + 104, artSize, 26, payload.title, palette, isLight);
      }

      const listX = pad + artSize + 46;
      const listW = W - listX - pad;
      let ly = 136;

      songs.slice(0, 6).forEach((song, idx) => {
        drawGlassSurface(ctx, listX, ly, listW, 64, 18, idx === 0, lightStyle);
        const thumb = song.artwork_url ? imageMap.get(song.artwork_url) ?? null : null;
        if (thumb) {
          drawCoverImage(ctx, thumb, listX + 10, ly + 8, 48, 48, 10);
        } else {
          drawVinylFallback(ctx, listX + 10, ly + 8, 48, 10, palette);
        }

        ctx.textAlign = "left";
        ctx.fillStyle = textPrimary;
        ctx.font = `700 24px ${fontSans}`;
        ctx.fillText(
          truncateText(ctx, `${idx + 1}. ${song.title}`, listW - 144),
          listX + 72,
          ly + 22
        );
        ctx.fillStyle = textSecondary;
        ctx.font = `500 18px ${fontSans}`;
        ctx.fillText(
          truncateText(ctx, song.artist || "—", listW - 144),
          listX + 72,
          ly + 48
        );

        if (opts.showRating && song.rating) {
          ctx.textAlign = "right";
          ctx.fillStyle = starColor;
          ctx.font = `700 20px ${fontSans}`;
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
      drawGlassSurface(ctx, pad, y, listW, heroH, 30, true, lightStyle);

      if (heroImg) {
        drawCoverImage(ctx, heroImg, pad + 22, y + 22, heroArt, heroArt, 22);
      } else {
        drawVinylFallback(ctx, pad + 22, y + 22, heroArt, 22, palette);
      }

      const infoX = pad + heroArt + 50;
      const infoW = listW - heroArt - 76;

      ctx.fillStyle = accentText;
      ctx.font = `700 ${isStory ? 22 : 19}px ${FONT_MONO}`;
      ctx.fillText(`FEATURED · ${songs.length} TRACKS`, infoX, y + 54);

      ctx.fillStyle = textPrimary;
      fitFontSize(ctx, payload.title, infoW, isStory ? 50 : 42, 24, "800", fontSans);
      ctx.fillText(truncateText(ctx, payload.title, infoW), infoX, y + (isStory ? 116 : 102));

      if (featuredSong) {
        ctx.fillStyle = textPrimary;
        ctx.font = `700 ${isStory ? 30 : 24}px ${fontSans}`;
        ctx.fillText(
          truncateText(ctx, `♪ ${featuredSong.title}`, infoW),
          infoX,
          y + (isStory ? 174 : 150)
        );
        ctx.fillStyle = textSecondary;
        ctx.font = `500 ${isStory ? 24 : 20}px ${fontSans}`;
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
          palette,
          isLight
        );
      }

      y += heroH + (isStory ? 34 : 26);

      // Tracklist Rows
      const maxVisible = isStory ? 9 : 6;
      const rowH = isStory ? 124 : 112;

      songs.slice(0, maxVisible).forEach((song, idx) => {
        drawGlassSurface(ctx, pad, y, listW, rowH - 14, 22, idx === 0, lightStyle);

        const thumbSize = isStory ? 84 : 74;
        const thumb = song.artwork_url ? imageMap.get(song.artwork_url) ?? null : null;
        if (thumb) {
          drawCoverImage(ctx, thumb, pad + 16, y + 13, thumbSize, thumbSize, 14);
        } else {
          drawVinylFallback(ctx, pad + 16, y + 13, thumbSize, 14, palette);
        }

        ctx.textAlign = "left";
        ctx.fillStyle = accentText;
        ctx.font = `700 22px ${FONT_MONO}`;
        ctx.fillText(String(idx + 1).padStart(2, "0"), pad + thumbSize + 36, y + (isStory ? 40 : 34));

        ctx.fillStyle = textPrimary;
        ctx.font = `700 ${isStory ? 34 : 30}px ${fontSans}`;
        ctx.fillText(
          truncateText(ctx, song.title, listW - thumbSize - 196),
          pad + thumbSize + 80,
          y + (isStory ? 40 : 34)
        );

        ctx.fillStyle = textSecondary;
        ctx.font = `500 ${isStory ? 25 : 22}px ${fontSans}`;
        ctx.fillText(
          truncateText(ctx, song.artist || "Artist unset", listW - thumbSize - 196),
          pad + thumbSize + 80,
          y + (isStory ? 80 : 72)
        );

        if (opts.showRating && song.rating) {
          ctx.textAlign = "right";
          ctx.fillStyle = starColor;
          ctx.font = `700 26px ${fontSans}`;
          ctx.fillText(`★ ${song.rating}`, pad + listW - 24, y + (rowH - 14) / 2);
        }

        y += rowH;
      });

      if (songs.length > maxVisible) {
        ctx.textAlign = "center";
        ctx.fillStyle = textMuted;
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
      const cell = 128;
      const gap = 12;
      const gx = W - pad - (cell * 3 + gap * 2);
      const gy = 126;
      const leftMaxW = gx - pad - 32;

      ctx.textAlign = "left";
      ctx.fillStyle = textPrimary;
      fitFontSize(ctx, payload.title, leftMaxW, 58, 28, "800", fontSans);
      ctx.fillText(truncateText(ctx, payload.title, leftMaxW), pad, 174);

      ctx.fillStyle = accentText;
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
        drawGlassSurface(ctx, sx, sy, 150, 124, 22, true, lightStyle);
        ctx.fillStyle = textMuted;
        ctx.font = `700 15px ${FONT_MONO}`;
        ctx.fillText(st.label, sx + 20, sy + 36);
        ctx.fillStyle = textPrimary;
        ctx.font = `800 38px ${fontSans}`;
        ctx.fillText(st.value, sx + 20, sy + 86);
      });

      if (opts.showWaveform) {
        drawWaveformBars(ctx, pad, 434, 480, 44, payload.title, palette, isLight);
      }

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
      ctx.fillStyle = textPrimary;
      fitFontSize(ctx, payload.title, maxW, isStory ? 76 : 66, 36, "800", fontSans);
      ctx.fillText(truncateText(ctx, payload.title, maxW), pad, y);
      y += isStory ? 66 : 54;

      // 3 Stat Glass Cards
      const stats = [
        {
          label: opts.labels?.statSongs ?? "聴いた曲数",
          value: opts.labels?.statSongsValue
            ? opts.labels.statSongsValue(songs.length)
            : `${songs.length} 曲`,
        },
        {
          label: opts.labels?.statDays ?? "記録日数",
          value: opts.labels?.statDaysValue
            ? opts.labels.statDaysValue(daysCount)
            : `${daysCount} 日`,
        },
        {
          label: opts.labels?.statAvg ?? "平均評価",
          value: `★ ${avgRating}`,
        },
      ];
      const boxW = (maxW - 28) / 3;
      const boxH = isStory ? 132 : 114;
      stats.forEach((st, i) => {
        const sx = pad + i * (boxW + 14);
        drawGlassSurface(ctx, sx, y, boxW, boxH, 24, true, lightStyle);
        ctx.fillStyle = textMuted;
        ctx.font = `600 18px ${fontSans}`;
        ctx.fillText(st.label, sx + 22, y + 36);
        ctx.fillStyle = textPrimary;
        ctx.font = `800 ${isStory ? 40 : 34}px ${fontSans}`;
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
          ctx.font = `700 18px ${fontSans}`;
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
          palette,
          isLight
        );
      }
    }
  }

  // Bottom Footer Branding
  ctx.textAlign = "left";
  ctx.fillStyle = textMuted;
  ctx.font = `600 ${isWide ? 16 : 20}px ${FONT_MONO}`;
  ctx.fillText("SOUNDAY · DAILY MUSIC LOG", pad, H - bottomSafe);

  if (opts.showUsername) {
    ctx.textAlign = "right";
    ctx.fillStyle = accentText;
    ctx.fillText(`@${payload.username || "music-lover"}`, W - pad, H - bottomSafe);
  }
}

export interface SnsShareTextLabels {
  hashtag: string;
  postDayHeader: (title: string, count: number) => string;
  postPeriodHeader: (title: string) => string;
  postPeriodTotals: (songs: number, days: number) => string;
  postAndMore: (count: number) => string;
}

export function buildSnsShareText(
  payload: ShareCardPayload,
  labels?: SnsShareTextLabels
): string {
  const hashtag = labels?.hashtag ?? "#Sounday #音楽ログ";

  if (payload.mode === "single" && payload.songs[0]) {
    const s = payload.songs[0];
    const stars = s.rating ? ` ${"★".repeat(s.rating)}` : "";
    const lines = [
      `🎵 Sounday (${s.listened_date})`,
      `"${s.title}"${s.artist ? ` / ${s.artist}` : ""}${stars}`,
    ];
    if (s.memo) lines.push(`💬 ${s.memo}`);
    lines.push(hashtag);
    return lines.join("\n");
  }

  if (payload.mode === "day") {
    const header = labels
      ? labels.postDayHeader(payload.title, payload.songs.length)
      : `🎧 ${payload.title} の Sounday（${payload.songs.length}曲）`;
    const lines = [
      header,
      "",
      ...payload.songs.map(
        (s, i) =>
          `${i + 1}. ${s.title}${s.artist ? ` / ${s.artist}` : ""}${
            s.rating ? ` ★${s.rating}` : ""
          }`
      ),
      "",
      hashtag,
    ];
    return lines.join("\n");
  }

  const days = new Set(payload.songs.map((s) => s.listened_date)).size;
  const periodHeader = labels
    ? labels.postPeriodHeader(payload.title)
    : `📀 ${payload.title} の Sounday まとめ`;
  const periodTotals = labels
    ? labels.postPeriodTotals(payload.songs.length, days)
    : `合計 ${payload.songs.length}曲 / ${days}日記録`;
  const moreLine =
    payload.songs.length > 5
      ? labels
        ? labels.postAndMore(payload.songs.length - 5)
        : `…ほか ${payload.songs.length - 5}曲`
      : "";

  return [
    periodHeader,
    periodTotals,
    "",
    ...payload.songs
      .slice(0, 5)
      .map((s) => `· ${s.title}${s.artist ? ` / ${s.artist}` : ""}`),
    moreLine,
    "",
    hashtag,
  ]
    .filter((l, idx, arr) => !(l === "" && arr[idx - 1] === ""))
    .join("\n");
}
