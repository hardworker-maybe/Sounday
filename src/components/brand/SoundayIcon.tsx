"use client";

import { useId } from "react";
import { useTheme } from "@/components/theme/ThemeProvider";
import {
  SOUNDAY_PLAY_PATH,
  SOUNDAY_S_BOTTOM_PATH,
  SOUNDAY_S_TOP_PATH,
  THEME_ICON_PALETTES,
} from "@/lib/soundayIcon";
import type { ThemeId } from "@/lib/themes";

interface SoundayIconProps {
  className?: string;
  /** Optional explicit theme override (defaults to active user theme) */
  themeId?: ThemeId;
  /** Render as a rounded app-icon badge (default: true) */
  rounded?: "full" | "app" | "none";
}

export function SoundayIcon({
  className = "h-9 w-9",
  themeId: overrideThemeId,
  rounded = "app",
}: SoundayIconProps) {
  const { themeId: activeThemeId } = useTheme();
  const uid = useId().replace(/:/g, "");
  const themeId = overrideThemeId ?? activeThemeId;
  const p = THEME_ICON_PALETTES[themeId] ?? THEME_ICON_PALETTES.midnight;

  const radiusClass =
    rounded === "full"
      ? "rounded-full"
      : rounded === "app"
        ? "rounded-[24%]"
        : "";

  return (
    <svg
      viewBox="0 0 1024 1024"
      className={`shrink-0 overflow-hidden shadow-md ${radiusClass} ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={`bg_${uid}`}
          x1="10%"
          y1="6%"
          x2="90%"
          y2="94%"
        >
          <stop offset="0%" stopColor={p.stops[0]} />
          <stop offset="48%" stopColor={p.stops[1]} />
          <stop offset="100%" stopColor={p.stops[2]} />
        </linearGradient>
        <radialGradient id={`m1_${uid}`} cx="22%" cy="16%" r="62%">
          <stop offset="0%" stopColor={p.meshTop} stopOpacity={p.meshTopOpacity} />
          <stop offset="100%" stopColor={p.meshTop} stopOpacity={0} />
        </radialGradient>
        <radialGradient id={`m2_${uid}`} cx="84%" cy="88%" r="60%">
          <stop
            offset="0%"
            stopColor={p.meshBottom}
            stopOpacity={p.meshBottomOpacity}
          />
          <stop offset="100%" stopColor={p.meshBottom} stopOpacity={0} />
        </radialGradient>
      </defs>

      <rect width="1024" height="1024" fill={`url(#bg_${uid})`} />
      <rect width="1024" height="1024" fill={`url(#m1_${uid})`} />
      <rect width="1024" height="1024" fill={`url(#m2_${uid})`} />

      {/* Subtle Vinyl Aura Rings */}
      <g fill="none" stroke={p.ringColor}>
        <circle cx="512" cy="512" r="414" strokeOpacity={p.ringOpacity} strokeWidth={14} />
        <circle cx="512" cy="512" r="354" strokeOpacity={p.ringOpacity * 0.7} strokeWidth={8} />
        <path
          d="M 218 282 A 376 376 0 0 1 482 138"
          strokeOpacity={p.arcOpacity}
          strokeWidth={14}
          strokeLinecap="round"
        />
        <path
          d="M 806 742 A 376 376 0 0 1 542 886"
          strokeOpacity={p.arcOpacity * 0.72}
          strokeWidth={14}
          strokeLinecap="round"
        />
      </g>

      {/* S × Play Symbol */}
      <g fill={p.symbolColor}>
        <path d={SOUNDAY_S_TOP_PATH} />
        <path d={SOUNDAY_S_BOTTOM_PATH} />
        <path d={SOUNDAY_PLAY_PATH} />
      </g>
    </svg>
  );
}
