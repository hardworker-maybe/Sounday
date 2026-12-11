import type { ThemeId } from "@/lib/themes";

export interface ThemeIconPalette {
  stops: [string, string, string];
  meshTop: string;
  meshTopOpacity: number;
  meshBottom: string;
  meshBottomOpacity: number;
  ringColor: string;
  ringOpacity: number;
  arcOpacity: number;
  symbolColor: string;
  shadowColor: string;
  shadowOpacity: number;
}

export const THEME_ICON_PALETTES: Record<ThemeId, ThemeIconPalette> = {
  midnight: {
    stops: ["#FDA4AF", "#F472B6", "#A78BFA"],
    meshTop: "#FFF1F2",
    meshTopOpacity: 0.36,
    meshBottom: "#6D28D9",
    meshBottomOpacity: 0.24,
    ringColor: "#FFFFFF",
    ringOpacity: 0.22,
    arcOpacity: 0.38,
    symbolColor: "#FFFFFF",
    shadowColor: "#5B21B6",
    shadowOpacity: 0.2,
  },
  yumekawa: {
    stops: ["#F9A8D4", "#C4B5FD", "#93C5FD"],
    meshTop: "#FDF2F8",
    meshTopOpacity: 0.36,
    meshBottom: "#A5F3FC",
    meshBottomOpacity: 0.32,
    ringColor: "#FFFFFF",
    ringOpacity: 0.26,
    arcOpacity: 0.46,
    symbolColor: "#FFFFFF",
    shadowColor: "#7E22CE",
    shadowOpacity: 0.2,
  },
  kissa: {
    stops: ["#CFA072", "#A9764E", "#7B5237"],
    meshTop: "#FEF3C7",
    meshTopOpacity: 0.28,
    meshBottom: "#3B2314",
    meshBottomOpacity: 0.3,
    ringColor: "#FDF6E9",
    ringOpacity: 0.24,
    arcOpacity: 0.4,
    symbolColor: "#FDF8EE",
    shadowColor: "#451A03",
    shadowOpacity: 0.26,
  },
  shinkai: {
    stops: ["#5BB5DC", "#5CC5BA", "#7CD9B8"],
    meshTop: "#ECFEFF",
    meshTopOpacity: 0.34,
    meshBottom: "#0F766E",
    meshBottomOpacity: 0.24,
    ringColor: "#FFFFFF",
    ringOpacity: 0.22,
    arcOpacity: 0.38,
    symbolColor: "#F8FFFE",
    shadowColor: "#115E59",
    shadowOpacity: 0.2,
  },
  asahi: {
    stops: ["#8AD8FA", "#FCE3C5", "#FDBA74"],
    meshTop: "#E0F2FE",
    meshTopOpacity: 0.44,
    meshBottom: "#FDA4AF",
    meshBottomOpacity: 0.3,
    ringColor: "#FFFFFF",
    ringOpacity: 0.28,
    arcOpacity: 0.48,
    symbolColor: "#FFFFFF",
    shadowColor: "#9A3412",
    shadowOpacity: 0.16,
  },
  yurucafe: {
    stops: ["#FFFDF2", "#FCE8A6", "#F4D078"],
    meshTop: "#FFFFFF",
    meshTopOpacity: 0.5,
    meshBottom: "#D97706",
    meshBottomOpacity: 0.14,
    ringColor: "#7A5840",
    ringOpacity: 0.16,
    arcOpacity: 0.28,
    symbolColor: "#7A5840",
    shadowColor: "#78350F",
    shadowOpacity: 0.14,
  },
  retro: {
    stops: ["#243F37", "#1B312C", "#162624"],
    meshTop: "#86EFAC",
    meshTopOpacity: 0.24,
    meshBottom: "#67E8F9",
    meshBottomOpacity: 0.18,
    ringColor: "#86EFAC",
    ringOpacity: 0.26,
    arcOpacity: 0.46,
    symbolColor: "#86EFAC",
    shadowColor: "#4ADE80",
    shadowOpacity: 0.26,
  },
};

export const SOUNDAY_S_TOP_PATH =
  "M 692 268 L 442 268 C 322 268, 242 342, 242 442 C 242 508, 282 558, 344 578 C 368 586, 392 568, 392 542 L 392 516 C 392 498, 380 484, 364 478 C 346 470, 336 456, 336 436 C 336 394, 376 364, 442 364 L 692 364 C 720 364, 742 342, 742 316 C 742 290, 720 268, 692 268 Z";

export const SOUNDAY_S_BOTTOM_PATH =
  "M 332 756 L 582 756 C 702 756, 782 682, 782 582 C 782 516, 742 466, 680 446 C 656 438, 632 456, 632 482 L 632 508 C 632 526, 644 540, 660 546 C 678 554, 688 568, 688 588 C 688 630, 648 660, 582 660 L 332 660 C 304 660, 282 682, 282 708 C 282 734, 304 756, 332 756 Z";

export const SOUNDAY_PLAY_PATH =
  "M 442 432 C 442 411, 465 398, 483 409 L 582 486 C 598 498, 598 526, 582 538 L 483 615 C 465 626, 442 613, 442 592 Z";

export function buildSoundayFaviconSvg(themeId: ThemeId): string {
  const p = THEME_ICON_PALETTES[themeId] ?? THEME_ICON_PALETTES.midnight;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><defs><clipPath id="c"><rect width="1024" height="1024" rx="224" ry="224"/></clipPath><linearGradient id="bg" x1="10%" y1="6%" x2="90%" y2="94%"><stop offset="0%" stop-color="${p.stops[0]}"/><stop offset="48%" stop-color="${p.stops[1]}"/><stop offset="100%" stop-color="${p.stops[2]}"/></linearGradient><radialGradient id="m1" cx="22%" cy="16%" r="62%"><stop offset="0%" stop-color="${p.meshTop}" stop-opacity="${p.meshTopOpacity}"/><stop offset="100%" stop-color="${p.meshTop}" stop-opacity="0"/></radialGradient><radialGradient id="m2" cx="84%" cy="88%" r="60%"><stop offset="0%" stop-color="${p.meshBottom}" stop-opacity="${p.meshBottomOpacity}"/><stop offset="100%" stop-color="${p.meshBottom}" stop-opacity="0"/></radialGradient></defs><g clip-path="url(#c)"><rect width="1024" height="1024" fill="url(#bg)"/><rect width="1024" height="1024" fill="url(#m1)"/><rect width="1024" height="1024" fill="url(#m2)"/><g fill="none" stroke="${p.ringColor}"><circle cx="512" cy="512" r="414" stroke-opacity="${p.ringOpacity}" stroke-width="14"/><path d="M 218 282 A 376 376 0 0 1 482 138" stroke-opacity="${p.arcOpacity}" stroke-width="14" stroke-linecap="round"/><path d="M 806 742 A 376 376 0 0 1 542 886" stroke-opacity="${(p.arcOpacity * 0.72).toFixed(2)}" stroke-width="14" stroke-linecap="round"/></g><g fill="${p.symbolColor}"><path d="${SOUNDAY_S_TOP_PATH}"/><path d="${SOUNDAY_S_BOTTOM_PATH}"/><path d="${SOUNDAY_PLAY_PATH}"/></g></g></svg>`;
}

export function buildSoundayFaviconDataUrl(themeId: ThemeId): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    buildSoundayFaviconSvg(themeId)
  )}`;
}
