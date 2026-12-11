import type { ThemeId } from "@/lib/themes";

export interface ThemeIconPalette {
  stops: [string, string, string];
  meshTop: string;
  meshTopOpacity: number;
  meshBottom: string;
  meshBottomOpacity: number;
  ringColor: string;
  symbolColor: string;
  shadowColor: string;
  shadowOpacity: number;
}

export const THEME_ICON_PALETTES: Record<ThemeId, ThemeIconPalette> = {
  midnight: {
    stops: ["#FB7185", "#EC4899", "#7C3AED"],
    meshTop: "#FFE4E6",
    meshTopOpacity: 0.3,
    meshBottom: "#3B0764",
    meshBottomOpacity: 0.34,
    ringColor: "#FFFFFF",
    symbolColor: "#FFFFFF",
    shadowColor: "#3B0764",
    shadowOpacity: 0.3,
  },
  yumekawa: {
    stops: ["#F472B6", "#C084FC", "#5EEAD4"],
    meshTop: "#FFF1F2",
    meshTopOpacity: 0.34,
    meshBottom: "#581C87",
    meshBottomOpacity: 0.24,
    ringColor: "#FFFFFF",
    symbolColor: "#FFFFFF",
    shadowColor: "#581C87",
    shadowOpacity: 0.24,
  },
  kissa: {
    stops: ["#F59E0B", "#D97706", "#92400E"],
    meshTop: "#FEF3C7",
    meshTopOpacity: 0.32,
    meshBottom: "#451A03",
    meshBottomOpacity: 0.36,
    ringColor: "#FEF3C7",
    symbolColor: "#FFFBEB",
    shadowColor: "#451A03",
    shadowOpacity: 0.36,
  },
  shinkai: {
    stops: ["#0284C7", "#0D9488", "#10B981"],
    meshTop: "#BAE6FD",
    meshTopOpacity: 0.3,
    meshBottom: "#064E3B",
    meshBottomOpacity: 0.32,
    ringColor: "#FFFFFF",
    symbolColor: "#FFFFFF",
    shadowColor: "#042F2E",
    shadowOpacity: 0.34,
  },
  asahi: {
    stops: ["#FB7185", "#F97316", "#F59E0B"],
    meshTop: "#FEF3C7",
    meshTopOpacity: 0.34,
    meshBottom: "#9A3412",
    meshBottomOpacity: 0.24,
    ringColor: "#FFFFFF",
    symbolColor: "#FFFFFF",
    shadowColor: "#7C2D12",
    shadowOpacity: 0.28,
  },
  yurucafe: {
    stops: ["#F8DF8B", "#F2CB63", "#E0A83A"],
    meshTop: "#FFFBEB",
    meshTopOpacity: 0.4,
    meshBottom: "#92400E",
    meshBottomOpacity: 0.18,
    ringColor: "#5E412C",
    symbolColor: "#4F3422",
    shadowColor: "#78350F",
    shadowOpacity: 0.18,
  },
  retro: {
    stops: ["#4ADE80", "#22C55E", "#06B6D4"],
    meshTop: "#DCFCE7",
    meshTopOpacity: 0.32,
    meshBottom: "#052E16",
    meshBottomOpacity: 0.3,
    ringColor: "#04160D",
    symbolColor: "#04160D",
    shadowColor: "#022C22",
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
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><defs><clipPath id="c"><rect width="1024" height="1024" rx="224" ry="224"/></clipPath><linearGradient id="bg" x1="10%" y1="6%" x2="90%" y2="94%"><stop offset="0%" stop-color="${p.stops[0]}"/><stop offset="48%" stop-color="${p.stops[1]}"/><stop offset="100%" stop-color="${p.stops[2]}"/></linearGradient><radialGradient id="m1" cx="22%" cy="16%" r="62%"><stop offset="0%" stop-color="${p.meshTop}" stop-opacity="${p.meshTopOpacity}"/><stop offset="100%" stop-color="${p.meshTop}" stop-opacity="0"/></radialGradient><radialGradient id="m2" cx="84%" cy="88%" r="60%"><stop offset="0%" stop-color="${p.meshBottom}" stop-opacity="${p.meshBottomOpacity}"/><stop offset="100%" stop-color="${p.meshBottom}" stop-opacity="0"/></radialGradient></defs><g clip-path="url(#c)"><rect width="1024" height="1024" fill="url(#bg)"/><rect width="1024" height="1024" fill="url(#m1)"/><rect width="1024" height="1024" fill="url(#m2)"/><g fill="none" stroke="${p.ringColor}"><circle cx="512" cy="512" r="414" stroke-opacity="0.18" stroke-width="14"/><path d="M 218 282 A 376 376 0 0 1 482 138" stroke-opacity="0.38" stroke-width="14" stroke-linecap="round"/><path d="M 806 742 A 376 376 0 0 1 542 886" stroke-opacity="0.28" stroke-width="14" stroke-linecap="round"/></g><g fill="${p.symbolColor}"><path d="${SOUNDAY_S_TOP_PATH}"/><path d="${SOUNDAY_S_BOTTOM_PATH}"/><path d="${SOUNDAY_PLAY_PATH}"/></g></g></svg>`;
}

export function buildSoundayFaviconDataUrl(themeId: ThemeId): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    buildSoundayFaviconSvg(themeId)
  )}`;
}
