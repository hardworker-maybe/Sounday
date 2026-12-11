import type { Locale } from "@/lib/i18n/config";
import type { ConcreteFontId } from "@/lib/themes";

/**
 * Per-locale Google Fonts stylesheet URL.
 * Japanese fonts are already bundled via next/font/google in layout.tsx,
 * so "ja" returns null and loads zero extra stylesheets.
 */
export const LOCALE_GOOGLE_FONTS_URL: Record<Locale, string | null> = {
  ja: null,
  en: "https://fonts.googleapis.com/css2?family=Quicksand:wght@500;700&family=Playfair+Display:wght@500;700&family=Caveat:wght@500;700&family=Silkscreen:wght@400;700&display=swap",
  zh: "https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;700&family=Noto+Serif+SC:wght@400;600;700&family=ZCOOL+KuaiLe&family=Long+Cang&family=ZCOOL+QingKe+HuangYou&display=swap",
  ko: "https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&family=Jua&family=Gowun+Batang:wght@400;700&family=Gaegu:wght@400;700&family=Do+Hyeon&display=swap",
};

/**
 * Curated font IDs shown in ThemeStudioModal for each locale.
 */
export const LOCALE_FONT_IDS: Record<Locale, readonly ConcreteFontId[]> = {
  ja: [
    "gothic",
    "maru",
    "mincho",
    "decol",
    "yomogi",
    "hachimaru",
    "pop",
    "rock",
    "dot",
  ],
  en: ["gothic", "maru", "mincho", "yomogi", "dot"],
  zh: ["gothic", "maru", "mincho", "yomogi", "rock"],
  ko: ["gothic", "maru", "mincho", "yomogi", "rock"],
};

/**
 * Map any ConcreteFontId (including Japanese-only ones or theme defaults)
 * to the closest available font ID for the active locale.
 */
export function normalizeFontIdForLocale(
  fontId: ConcreteFontId,
  locale: Locale
): ConcreteFontId {
  const available = LOCALE_FONT_IDS[locale];
  if (available.includes(fontId)) return fontId;

  if (locale === "en") {
    switch (fontId) {
      case "decol":
        return "mincho";
      case "hachimaru":
      case "pop":
        return "maru";
      case "rock":
        return "dot";
      default:
        return "gothic";
    }
  }

  // zh and ko share the same 5 curated slots: gothic, maru, mincho, yomogi, rock
  switch (fontId) {
    case "decol":
      return "mincho";
    case "hachimaru":
    case "pop":
      return "maru";
    case "dot":
      return "rock";
    default:
      return "gothic";
  }
}

/**
 * Return the CSS font-family stack for a given font ID and locale
 * (used for live preview cards in ThemeStudioModal).
 */
export function getFontFamilyForLocale(
  fontId: ConcreteFontId,
  locale: Locale
): string {
  const resolved = normalizeFontIdForLocale(fontId, locale);

  if (locale === "en") {
    switch (resolved) {
      case "maru":
        return '"Quicksand", var(--font-geist), sans-serif';
      case "mincho":
        return '"Playfair Display", Georgia, serif';
      case "yomogi":
        return '"Caveat", cursive';
      case "dot":
        return '"Silkscreen", monospace';
      case "gothic":
      default:
        return 'var(--font-geist), -apple-system, BlinkMacSystemFont, sans-serif';
    }
  }

  if (locale === "zh") {
    switch (resolved) {
      case "maru":
        return '"ZCOOL KuaiLe", "Noto Sans SC", "PingFang SC", sans-serif';
      case "mincho":
        return '"Noto Serif SC", "Songti SC", Georgia, serif';
      case "yomogi":
        return '"Long Cang", "Noto Sans SC", cursive';
      case "rock":
        return '"ZCOOL QingKe HuangYou", "Noto Sans SC", sans-serif';
      case "gothic":
      default:
        return 'var(--font-geist), "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
    }
  }

  if (locale === "ko") {
    switch (resolved) {
      case "maru":
        return '"Jua", "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
      case "mincho":
        return '"Gowun Batang", "Batang", Georgia, serif';
      case "yomogi":
        return '"Gaegu", "Noto Sans KR", cursive';
      case "rock":
        return '"Do Hyeon", "Noto Sans KR", sans-serif';
      case "gothic":
      default:
        return 'var(--font-geist), "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    }
  }

  // Japanese (uses next/font/google variables)
  switch (resolved) {
    case "maru":
      return "var(--font-zen-maru), var(--font-noto-jp), sans-serif";
    case "mincho":
      return "var(--font-shippori), serif";
    case "decol":
      return "var(--font-kaisei-decol), var(--font-shippori), serif";
    case "yomogi":
      return "var(--font-yomogi), var(--font-noto-jp), cursive";
    case "hachimaru":
      return "var(--font-hachimaru), var(--font-zen-maru), sans-serif";
    case "pop":
      return "var(--font-mochiy-pop), var(--font-zen-maru), sans-serif";
    case "rock":
      return "var(--font-rocknroll), var(--font-noto-jp), sans-serif";
    case "dot":
      return "var(--font-dot), monospace";
    case "gothic":
    default:
      return "var(--font-geist), var(--font-noto-jp), sans-serif";
  }
}
