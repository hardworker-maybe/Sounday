import type { Locale } from "@/lib/i18n/config";

function pickGoogleFontFamily(text: string, locale?: Locale): string {
  // Detect Hangul characters
  if (locale === "ko" || /[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/.test(text)) {
    return "Noto+Sans+KR";
  }
  if (locale === "zh") {
    return "Noto+Sans+SC";
  }
  return "Noto+Sans+JP";
}

export async function loadOgFont(
  text: string,
  weight: 400 | 700 = 700,
  locale?: Locale
): Promise<ArrayBuffer | null> {
  try {
    const uniqueChars = Array.from(new Set(text)).join("");
    if (!uniqueChars) return null;

    const family = pickGoogleFontFamily(uniqueChars, locale);
    const cssUrl = `https://fonts.googleapis.com/css2?family=${family}:wght@${weight}&text=${encodeURIComponent(
      uniqueChars
    )}`;

    const cssRes = await fetch(cssUrl, {
      next: { revalidate: 86400 },
    });
    if (!cssRes.ok) return null;

    const css = await cssRes.text();
    const fontUrlMatch = css.match(
      /src:\s*url\(([^)]+)\)\s*format\(['"]?(opentype|truetype|woff)['"]?\)/
    );
    if (!fontUrlMatch?.[1]) return null;

    const fontRes = await fetch(fontUrlMatch[1], {
      next: { revalidate: 86400 },
    });
    if (!fontRes.ok) return null;

    return await fontRes.arrayBuffer();
  } catch {
    return null;
  }
}

/** Backwards-compatible alias */
export const loadJapaneseOgFont = loadOgFont;
