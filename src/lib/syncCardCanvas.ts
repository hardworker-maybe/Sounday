import type { Profile } from "@/types/song";
import type { FriendTasteMatch } from "@/types/friends";

export type SyncCardTheme = "replay" | "liquid" | "soft_wave" | "frosted";
export type SyncCardAspect = "story" | "portrait" | "wide";

export interface SyncCardPayload {
  me: Profile;
  friend: Profile;
  match: FriendTasteMatch;
}

export interface SyncCardOptions {
  theme: SyncCardTheme;
  aspect: SyncCardAspect;
  fontFamily?: string;
}

export const SYNC_CARD_THEMES: {
  id: SyncCardTheme;
  name: string;
  swatch: string;
}[] = [
  {
    id: "replay",
    name: "Aura",
    swatch: "from-rose-500 via-fuchsia-500 to-indigo-500",
  },
  {
    id: "liquid",
    name: "Glass",
    swatch: "from-sky-400 via-indigo-500 to-fuchsia-500",
  },
  {
    id: "soft_wave",
    name: "Pastel",
    swatch: "from-rose-200 via-violet-200 to-teal-200",
  },
  {
    id: "frosted",
    name: "Light",
    swatch: "from-white via-pink-200 to-sky-200",
  },
];

const FONT_SANS =
  '"Geist", "Noto Sans JP", "Hiragino Kaku Gothic ProN", "PingFang SC", "Microsoft YaHei", "Apple SD Gothic Neo", "Malgun Gothic", "Yu Gothic", system-ui, sans-serif';

async function loadImageViaProxy(
  url: string | null | undefined
): Promise<HTMLImageElement | null> {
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

function getAspectDimensions(aspect: SyncCardAspect): {
  width: number;
  height: number;
} {
  if (aspect === "wide") return { width: 1200, height: 630 };
  if (aspect === "portrait") return { width: 1080, height: 1350 };
  return { width: 1080, height: 1920 };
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

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) {
    cut = cut.slice(0, -1);
  }
  return `${cut}…`;
}

function formatShortDate(iso: string): string {
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  return `${Number(parts[1])}/${Number(parts[2])}`;
}

function drawAvatarCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  img: HTMLImageElement | null,
  initial: string,
  gradColors: [string, string],
  ringColor: string,
  font: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  if (img) {
    const scale = Math.max((radius * 2) / img.width, (radius * 2) / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
  } else {
    const g = ctx.createLinearGradient(
      cx - radius,
      cy - radius,
      cx + radius,
      cy + radius
    );
    g.addColorStop(0, gradColors[0]);
    g.addColorStop(1, gradColors[1]);
    ctx.fillStyle = g;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

    ctx.fillStyle = "#ffffff";
    ctx.font = `800 ${Math.round(radius * 0.85)}px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(initial, cx, cy + radius * 0.04);
  }
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = Math.max(4, Math.round(radius * 0.07));
  ctx.stroke();
  ctx.restore();
}

function drawBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: SyncCardTheme
) {
  if (theme === "frosted") {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#fff7fb");
    bg.addColorStop(0.5, "#f5f3ff");
    bg.addColorStop(1, "#eff6ff");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const orb1 = ctx.createRadialGradient(w * 0.2, h * 0.2, 20, w * 0.2, h * 0.2, w * 0.65);
    orb1.addColorStop(0, "rgba(251, 113, 133, 0.22)");
    orb1.addColorStop(1, "rgba(251, 113, 133, 0)");
    ctx.fillStyle = orb1;
    ctx.fillRect(0, 0, w, h);

    const orb2 = ctx.createRadialGradient(w * 0.82, h * 0.78, 20, w * 0.82, h * 0.78, w * 0.65);
    orb2.addColorStop(0, "rgba(99, 102, 241, 0.2)");
    orb2.addColorStop(1, "rgba(99, 102, 241, 0)");
    ctx.fillStyle = orb2;
    ctx.fillRect(0, 0, w, h);
    return;
  }

  if (theme === "soft_wave") {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#fdf2f8");
    bg.addColorStop(0.45, "#f3e8ff");
    bg.addColorStop(1, "#e0f2fe");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.fillStyle = "rgba(244, 114, 182, 0.16)";
    ctx.beginPath();
    ctx.moveTo(0, h * 0.62);
    ctx.bezierCurveTo(w * 0.3, h * 0.5, w * 0.7, h * 0.75, w, h * 0.58);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(167, 139, 250, 0.16)";
    ctx.beginPath();
    ctx.moveTo(0, h * 0.74);
    ctx.bezierCurveTo(w * 0.35, h * 0.86, w * 0.65, h * 0.64, w, h * 0.76);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  if (theme === "liquid") {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#0b1120");
    bg.addColorStop(0.5, "#171c3a");
    bg.addColorStop(1, "#1e1b4b");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const orb1 = ctx.createRadialGradient(w * 0.2, h * 0.18, 20, w * 0.2, h * 0.18, w * 0.7);
    orb1.addColorStop(0, "rgba(56, 189, 248, 0.34)");
    orb1.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = orb1;
    ctx.fillRect(0, 0, w, h);

    const orb2 = ctx.createRadialGradient(w * 0.85, h * 0.82, 20, w * 0.85, h * 0.82, w * 0.75);
    orb2.addColorStop(0, "rgba(217, 70, 239, 0.3)");
    orb2.addColorStop(1, "rgba(217, 70, 239, 0)");
    ctx.fillStyle = orb2;
    ctx.fillRect(0, 0, w, h);
    return;
  }

  // Default: replay (Aura Glow)
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#140b1f");
  bg.addColorStop(0.5, "#1d1030");
  bg.addColorStop(1, "#0f172a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const orb1 = ctx.createRadialGradient(w * 0.22, h * 0.22, 20, w * 0.22, h * 0.22, w * 0.72);
  orb1.addColorStop(0, "rgba(244, 63, 94, 0.42)");
  orb1.addColorStop(1, "rgba(244, 63, 94, 0)");
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, w, h);

  const orb2 = ctx.createRadialGradient(w * 0.8, h * 0.78, 20, w * 0.8, h * 0.78, w * 0.72);
  orb2.addColorStop(0, "rgba(139, 92, 246, 0.38)");
  orb2.addColorStop(1, "rgba(139, 92, 246, 0)");
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, w, h);
}

export async function renderSyncCardToCanvas(
  canvas: HTMLCanvasElement,
  payload: SyncCardPayload,
  options: SyncCardOptions
): Promise<void> {
  const { width, height } = getAspectDimensions(options.aspect);
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const font = options.fontFamily || FONT_SANS;
  const isLight = options.theme === "frosted" || options.theme === "soft_wave";

  const textPrimary = isLight ? "#18181b" : "#ffffff";
  const textSecondary = isLight
    ? "rgba(24, 24, 27, 0.62)"
    : "rgba(255, 255, 255, 0.68)";
  const panelFill = isLight
    ? "rgba(255, 255, 255, 0.68)"
    : "rgba(255, 255, 255, 0.08)";
  const panelStroke = isLight
    ? "rgba(24, 24, 27, 0.08)"
    : "rgba(255, 255, 255, 0.16)";
  const pillFill = isLight
    ? "rgba(244, 63, 94, 0.10)"
    : "rgba(255, 255, 255, 0.12)";
  const pillText = isLight ? "#be123c" : "rgba(255, 255, 255, 0.88)";
  const avatarRing = isLight ? "#ffffff" : "rgba(255, 255, 255, 0.85)";

  // Load images in parallel
  const meAvatarUrl =
    payload.me.favorite_song?.use_as_avatar && payload.me.favorite_song?.artwork_url
      ? payload.me.favorite_song.artwork_url
      : null;
  const friendAvatarUrl =
    payload.friend.favorite_song?.use_as_avatar &&
    payload.friend.favorite_song?.artwork_url
      ? payload.friend.favorite_song.artwork_url
      : null;

  const topTracks = payload.match.syncHistory.slice(0, 3);
  const [meImg, friendImg, ...trackImgs] = await Promise.all([
    loadImageViaProxy(meAvatarUrl),
    loadImageViaProxy(friendAvatarUrl),
    ...topTracks.map((t) => loadImageViaProxy(t.artwork_url)),
  ]);

  drawBackground(ctx, width, height, options.theme);

  const myName = payload.me.display_name || payload.me.username;
  const friendName = payload.friend.display_name || payload.friend.username;
  const myInitial = (myName || "S").slice(0, 1).toUpperCase();
  const friendInitial = (friendName || "F").slice(0, 1).toUpperCase();
  const score = payload.match.score;

  const pills: string[] = [
    ...payload.match.sharedArtists.slice(0, 2),
    ...payload.match.sharedTags.slice(0, 2).map((t) => `#${t}`),
  ].slice(0, 4);

  if (options.aspect === "wide") {
    // =================================================================
    // WIDE (1200 x 630) - Two-column minimal poster
    // =================================================================
    const pad = 56;
    drawRoundedRect(ctx, pad, pad, width - pad * 2, height - pad * 2, 38);
    ctx.fillStyle = panelFill;
    ctx.fill();
    ctx.strokeStyle = panelStroke;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Left column: Brand, Avatars & Score
    const leftCenterX = width * 0.31;

    ctx.fillStyle = textSecondary;
    ctx.font = `700 18px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SOUNDAY", leftCenterX, pad + 56);

    const avR = 58;
    const avY = pad + 165;
    drawAvatarCircle(
      ctx,
      leftCenterX - 66,
      avY,
      avR,
      meImg,
      myInitial,
      ["#f43f5e", "#ec4899"],
      avatarRing,
      font
    );
    drawAvatarCircle(
      ctx,
      leftCenterX + 66,
      avY,
      avR,
      friendImg,
      friendInitial,
      ["#8b5cf6", "#6366f1"],
      avatarRing,
      font
    );

    // "&" badge between avatars
    ctx.save();
    ctx.beginPath();
    ctx.arc(leftCenterX, avY, 22, 0, Math.PI * 2);
    ctx.fillStyle = isLight ? "#fff1f2" : "#1e1b4b";
    ctx.fill();
    ctx.strokeStyle = "#fb7185";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = isLight ? "#e11d48" : "#fda4af";
    ctx.font = `800 22px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("&", leftCenterX, avY + 1);
    ctx.restore();

    ctx.fillStyle = textPrimary;
    ctx.font = `800 28px ${font}`;
    ctx.textAlign = "center";
    ctx.fillText(
      truncateText(ctx, `${myName} & ${friendName}`, 420),
      leftCenterX,
      avY + 94
    );

    // Big Score
    const scoreGrad = ctx.createLinearGradient(
      leftCenterX - 110,
      avY + 140,
      leftCenterX + 110,
      avY + 230
    );
    scoreGrad.addColorStop(0, "#fb7185");
    scoreGrad.addColorStop(0.5, "#e879f9");
    scoreGrad.addColorStop(1, "#818cf8");
    ctx.fillStyle = scoreGrad;
    ctx.font = `900 108px ${font}`;
    ctx.fillText(score > 0 ? `${score}%` : "—", leftCenterX, avY + 196);

    // Right column: Synced Tracks + Pills
    const rightX = width * 0.56;
    const rightW = width - pad - rightX - 36;

    if (topTracks.length > 0) {
      const rowH = 114;
      const startY = pad + 88;
      topTracks.forEach((track, i) => {
        const y = startY + i * (rowH + 14);
        drawRoundedRect(ctx, rightX, y, rightW, rowH, 22);
        ctx.fillStyle = isLight
          ? "rgba(255,255,255,0.75)"
          : "rgba(255,255,255,0.07)";
        ctx.fill();

        const artSize = 82;
        const artX = rightX + 16;
        const artY = y + (rowH - artSize) / 2;
        ctx.save();
        drawRoundedRect(ctx, artX, artY, artSize, artSize, 16);
        ctx.clip();
        const img = trackImgs[i];
        if (img) {
          ctx.drawImage(img, artX, artY, artSize, artSize);
        } else {
          const g = ctx.createLinearGradient(artX, artY, artX + artSize, artY + artSize);
          g.addColorStop(0, "rgba(244,63,94,0.5)");
          g.addColorStop(1, "rgba(99,102,241,0.5)");
          ctx.fillStyle = g;
          ctx.fillRect(artX, artY, artSize, artSize);
        }
        ctx.restore();

        const tx = artX + artSize + 18;
        const maxTw = rightW - artSize - 50;
        ctx.textAlign = "left";
        ctx.fillStyle = textPrimary;
        ctx.font = `700 24px ${font}`;
        ctx.fillText(truncateText(ctx, track.title, maxTw), tx, y + 40);

        ctx.fillStyle = textSecondary;
        ctx.font = `600 18px ${font}`;
        const sub =
          track.type === "same_day_song" || track.type === "same_day_artist"
            ? `✨ ${formatShortDate(track.friendDate)}${track.artist ? ` · ${track.artist}` : ""}`
            : track.artist || `${formatShortDate(track.myDate)} ⇄ ${formatShortDate(track.friendDate)}`;
        ctx.fillText(truncateText(ctx, sub, maxTw), tx, y + 74);
      });
    }

    // Pills at bottom right
    if (pills.length > 0) {
      let px = rightX;
      const py = height - pad - 48;
      ctx.font = `700 18px ${font}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      for (const pill of pills) {
        const pw = ctx.measureText(pill).width + 28;
        if (px + pw > width - pad - 24) break;
        drawRoundedRect(ctx, px, py - 18, pw, 36, 18);
        ctx.fillStyle = pillFill;
        ctx.fill();
        ctx.fillStyle = pillText;
        ctx.fillText(pill, px + 14, py + 1);
        px += pw + 10;
      }
    }
    return;
  }

  // =================================================================
  // VERTICAL (STORY 1080x1920 & PORTRAIT 1080x1350)
  // =================================================================
  const isStory = options.aspect === "story";
  const padX = 76;
  const padY = isStory ? 130 : 72;
  const cardW = width - padX * 2;
  const cardH = height - padY * 2;

  drawRoundedRect(ctx, padX, padY, cardW, cardH, 52);
  ctx.fillStyle = panelFill;
  ctx.fill();
  ctx.strokeStyle = panelStroke;
  ctx.lineWidth = 2;
  ctx.stroke();

  const cx = width / 2;

  // Top brand
  ctx.fillStyle = textSecondary;
  ctx.font = `700 26px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("SOUNDAY  ·  SYNC", cx, padY + (isStory ? 90 : 66));

  // Avatars
  const avR = isStory ? 96 : 80;
  const avY = padY + (isStory ? 290 : 210);
  const avOffset = isStory ? 114 : 96;

  drawAvatarCircle(
    ctx,
    cx - avOffset,
    avY,
    avR,
    meImg,
    myInitial,
    ["#f43f5e", "#ec4899"],
    avatarRing,
    font
  );
  drawAvatarCircle(
    ctx,
    cx + avOffset,
    avY,
    avR,
    friendImg,
    friendInitial,
    ["#8b5cf6", "#6366f1"],
    avatarRing,
    font
  );

  // Center "&" badge
  ctx.save();
  const badgeR = isStory ? 34 : 28;
  ctx.beginPath();
  ctx.arc(cx, avY, badgeR, 0, Math.PI * 2);
  ctx.fillStyle = isLight ? "#fff1f2" : "#1e1b4b";
  ctx.fill();
  ctx.strokeStyle = "#fb7185";
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.fillStyle = isLight ? "#e11d48" : "#fda4af";
  ctx.font = `800 ${isStory ? 34 : 28}px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("&", cx, avY + 2);
  ctx.restore();

  // Names
  ctx.fillStyle = textPrimary;
  ctx.font = `800 ${isStory ? 44 : 38}px ${font}`;
  ctx.textAlign = "center";
  ctx.fillText(
    truncateText(ctx, `${myName} & ${friendName}`, cardW - 96),
    cx,
    avY + avR + (isStory ? 74 : 58)
  );

  // Score
  const scoreY = avY + avR + (isStory ? 230 : 185);
  const scoreGrad = ctx.createLinearGradient(cx - 180, scoreY - 70, cx + 180, scoreY + 70);
  scoreGrad.addColorStop(0, "#fb7185");
  scoreGrad.addColorStop(0.5, "#e879f9");
  scoreGrad.addColorStop(1, "#818cf8");
  ctx.fillStyle = scoreGrad;
  ctx.font = `900 ${isStory ? 184 : 154}px ${font}`;
  ctx.fillText(score > 0 ? `${score}%` : "—", cx, scoreY);

  // Synced Tracks Artwork Row
  if (topTracks.length > 0) {
    const count = topTracks.length;
    const gap = 28;
    const artSize =
      count === 1
        ? isStory
          ? 340
          : 260
        : count === 2
          ? isStory
            ? 290
            : 245
          : isStory
            ? 246
            : 224;
    const totalRowW = count * artSize + (count - 1) * gap;
    const startX = cx - totalRowW / 2;
    const artTopY = scoreY + (isStory ? 195 : 138);

    topTracks.forEach((track, i) => {
      const x = startX + i * (artSize + gap);
      ctx.save();
      drawRoundedRect(ctx, x, artTopY, artSize, artSize, 28);
      ctx.clip();
      const img = trackImgs[i];
      if (img) {
        ctx.drawImage(img, x, artTopY, artSize, artSize);
      } else {
        const g = ctx.createLinearGradient(x, artTopY, x + artSize, artTopY + artSize);
        g.addColorStop(0, "rgba(244,63,94,0.45)");
        g.addColorStop(1, "rgba(99,102,241,0.45)");
        ctx.fillStyle = g;
        ctx.fillRect(x, artTopY, artSize, artSize);
      }
      ctx.restore();

      ctx.save();
      drawRoundedRect(ctx, x, artTopY, artSize, artSize, 28);
      ctx.strokeStyle = panelStroke;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // Track title
      ctx.fillStyle = textPrimary;
      ctx.font = `700 ${count === 3 ? 23 : 26}px ${font}`;
      ctx.textAlign = "center";
      ctx.fillText(
        truncateText(ctx, track.title, artSize),
        x + artSize / 2,
        artTopY + artSize + 36
      );

      // Same-day sparkle date or artist
      if (track.type === "same_day_song" || track.type === "same_day_artist") {
        ctx.fillStyle = isLight ? "#e11d48" : "#fda4af";
        ctx.font = `700 20px ${font}`;
        ctx.fillText(
          `✨ ${formatShortDate(track.friendDate)}`,
          x + artSize / 2,
          artTopY + artSize + 68
        );
      } else if (track.artist) {
        ctx.fillStyle = textSecondary;
        ctx.font = `600 19px ${font}`;
        ctx.fillText(
          truncateText(ctx, track.artist, artSize),
          x + artSize / 2,
          artTopY + artSize + 68
        );
      }
    });
  }

  // Bottom pills
  if (pills.length > 0) {
    ctx.font = `700 24px ${font}`;
    const pillPadX = 24;
    const pillH = 48;
    const pillGap = 14;
    const measured = pills.map((p) => ({
      text: p,
      w: ctx.measureText(p).width + pillPadX * 2,
    }));
    const totalW =
      measured.reduce((acc, m) => acc + m.w, 0) +
      pillGap * (measured.length - 1);
    let curX = cx - Math.min(totalW, cardW - 80) / 2;
    const py = padY + cardH - (isStory ? 105 : 74);

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    for (const m of measured) {
      if (curX + m.w > padX + cardW - 40) break;
      drawRoundedRect(ctx, curX, py - pillH / 2, m.w, pillH, pillH / 2);
      ctx.fillStyle = pillFill;
      ctx.fill();
      ctx.fillStyle = pillText;
      ctx.fillText(m.text, curX + pillPadX, py + 1);
      curX += m.w + pillGap;
    }
  }
}
