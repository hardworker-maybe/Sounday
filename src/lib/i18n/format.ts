import { getIntlLocale, type Locale } from "./config";

export type TranslationParams = Record<string, string | number>;

/**
 * Replace `{key}` placeholders in a template string.
 */
export function interpolate(
  template: string,
  params?: TranslationParams
): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, key) => {
    const value = params[key];
    return value === undefined ? match : String(value);
  });
}

function parseYmd(dateStr: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);
  return new Date(Date.UTC(year, month, day, 12, 0, 0));
}

/**
 * Format a YYYY-MM-DD date with weekday, e.g.:
 * - ja: 2026年5月12日(火)
 * - en: Tue, May 12, 2026
 * - zh: 2026年5月12日 周二
 * - ko: 2026년 5월 12일 (화)
 */
export function formatDateWithWeekday(dateStr: string, locale: Locale): string {
  const date = parseYmd(dateStr);
  if (!date) return dateStr;

  const intl = getIntlLocale(locale);
  if (locale === "ja") {
    const y = date.getUTCFullYear();
    const m = date.getUTCMonth() + 1;
    const d = date.getUTCDate();
    const wd = new Intl.DateTimeFormat("ja-JP", {
      weekday: "short",
      timeZone: "UTC",
    }).format(date);
    return `${y}年${m}月${d}日(${wd})`;
  }

  return new Intl.DateTimeFormat(intl, {
    year: "numeric",
    month: "short",
    day: "numeric",
    weekday: "short",
    timeZone: "UTC",
  }).format(date);
}

/**
 * Format a YYYY-MM-DD date as compact month/day or full date, e.g.:
 * - ja: 2026/05/12 or 5月12日
 */
export function formatShortMonthDay(dateStr: string, locale: Locale): string {
  const date = parseYmd(dateStr);
  if (!date) return dateStr;
  return new Intl.DateTimeFormat(getIntlLocale(locale), {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/**
 * Format YYYY-MM or (year, monthIndex 0-11) as localized Year + Month.
 */
export function formatYearMonth(
  year: number,
  monthIndex: number,
  locale: Locale
): string {
  const date = new Date(Date.UTC(year, monthIndex, 1, 12, 0, 0));
  return new Intl.DateTimeFormat(getIntlLocale(locale), {
    year: "numeric",
    month: locale === "en" ? "long" : "short",
    timeZone: "UTC",
  }).format(date);
}

/**
 * Format a YYYY-MM string (e.g. "2026-05") as localized Year + Month.
 */
export function formatYmString(ym: string, locale: Locale): string {
  const m = /^(\d{4})-(\d{2})$/.exec(ym);
  if (!m) return ym;
  return formatYearMonth(Number(m[1]), Number(m[2]) - 1, locale);
}

/**
 * Localized weekday labels starting from Sunday (0=Sun ... 6=Sat).
 */
export function getWeekdayLabels(locale: Locale): string[] {
  const intl = getIntlLocale(locale);
  const fmt = new Intl.DateTimeFormat(intl, {
    weekday: "short",
    timeZone: "UTC",
  });
  // 2024-01-07 is a Sunday
  return Array.from({ length: 7 }, (_, i) =>
    fmt.format(new Date(Date.UTC(2024, 0, 7 + i, 12, 0, 0)))
  );
}

/**
 * Format a relative timestamp like "たった今", "3m ago", "2小时前", "5분 전".
 */
export function formatRelativeTime(isoString: string, locale: Locale): string {
  const time = new Date(isoString).getTime();
  if (!Number.isFinite(time)) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - time) / 1000));

  if (diffSec < 60) {
    if (locale === "ja") return "たった今";
    if (locale === "en") return "Just now";
    if (locale === "zh") return "刚刚";
    return "방금 전";
  }

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    if (locale === "ja") return `${diffMin}分前`;
    if (locale === "en") return `${diffMin}m ago`;
    if (locale === "zh") return `${diffMin}分钟前`;
    return `${diffMin}분 전`;
  }

  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) {
    if (locale === "ja") return `${diffHr}時間前`;
    if (locale === "en") return `${diffHr}h ago`;
    if (locale === "zh") return `${diffHr}小时前`;
    return `${diffHr}시간 전`;
  }

  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 14) {
    if (locale === "ja") return `${diffDay}日前`;
    if (locale === "en") return `${diffDay}d ago`;
    if (locale === "zh") return `${diffDay}天前`;
    return `${diffDay}일 전`;
  }

  return new Intl.DateTimeFormat(getIntlLocale(locale), {
    month: "short",
    day: "numeric",
  }).format(new Date(time));
}
