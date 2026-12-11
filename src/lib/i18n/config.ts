export type Locale = "ja" | "en" | "zh" | "ko";

export const SUPPORTED_LOCALES: readonly Locale[] = [
  "ja",
  "en",
  "zh",
  "ko",
] as const;

export const DEFAULT_LOCALE: Locale = "ja";
export const LOCALE_COOKIE_NAME = "sounday-locale";

export interface LocaleMeta {
  code: Locale;
  /** Native display name shown in the language picker */
  nativeName: string;
  /** Short badge code */
  shortLabel: string;
  /** BCP 47 tag for Intl APIs */
  intlLocale: string;
  /** Default iTunes Search API store country code */
  itunesCountry: string;
  /** HTML lang attribute value */
  htmlLang: string;
}

export const LOCALE_META: Record<Locale, LocaleMeta> = {
  ja: {
    code: "ja",
    nativeName: "日本語",
    shortLabel: "JA",
    intlLocale: "ja-JP",
    itunesCountry: "JP",
    htmlLang: "ja",
  },
  en: {
    code: "en",
    nativeName: "English",
    shortLabel: "EN",
    intlLocale: "en-US",
    itunesCountry: "US",
    htmlLang: "en",
  },
  zh: {
    code: "zh",
    nativeName: "简体中文",
    shortLabel: "中文",
    intlLocale: "zh-CN",
    itunesCountry: "CN",
    htmlLang: "zh-CN",
  },
  ko: {
    code: "ko",
    nativeName: "한국어",
    shortLabel: "한국어",
    intlLocale: "ko-KR",
    itunesCountry: "KR",
    htmlLang: "ko",
  },
};

export function isLocale(value: string | null | undefined): value is Locale {
  if (!value) return false;
  return (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

/**
 * Normalize an arbitrary locale / BCP-47 language tag (e.g. "zh-CN", "en-GB", "ko-KR")
 * into one of our supported Locale codes.
 */
export function normalizeLocale(input: string | null | undefined): Locale | null {
  if (!input) return null;
  const cleaned = input.trim().toLowerCase().replace(/_/g, "-");
  if (!cleaned) return null;

  if (isLocale(cleaned)) return cleaned;

  const primary = cleaned.split("-")[0];
  if (primary === "ja") return "ja";
  if (primary === "en") return "en";
  if (primary === "zh") return "zh";
  if (primary === "ko") return "ko";

  return null;
}

/**
 * Parse an HTTP Accept-Language header and return the highest-priority supported locale.
 */
export function detectLocaleFromAcceptLanguage(
  header: string | null | undefined
): Locale {
  if (!header) return DEFAULT_LOCALE;

  const candidates = header
    .split(",")
    .map((part) => {
      const [rawTag, ...params] = part.trim().split(";");
      let q = 1;
      for (const p of params) {
        const [k, v] = p.trim().split("=");
        if (k === "q" && v) {
          const parsed = Number(v);
          if (Number.isFinite(parsed)) q = parsed;
        }
      }
      return { tag: rawTag.trim(), q };
    })
    .filter((item) => item.tag.length > 0 && item.q > 0)
    .sort((a, b) => b.q - a.q);

  for (const candidate of candidates) {
    const matched = normalizeLocale(candidate.tag);
    if (matched) return matched;
  }

  return DEFAULT_LOCALE;
}

export function getItunesCountryForLocale(locale: Locale): string {
  return LOCALE_META[locale]?.itunesCountry ?? "JP";
}

export function getIntlLocale(locale: Locale): string {
  return LOCALE_META[locale]?.intlLocale ?? "ja-JP";
}
