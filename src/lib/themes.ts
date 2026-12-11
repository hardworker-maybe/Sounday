export type ThemeId =
  | "midnight"
  | "yumekawa"
  | "kissa"
  | "shinkai"
  | "asahi"
  | "yurucafe"
  | "retro";

export type ConcreteFontId =
  | "gothic"
  | "maru"
  | "mincho"
  | "decol"
  | "yomogi"
  | "hachimaru"
  | "pop"
  | "rock"
  | "dot";

export type FontPreference = "theme" | ConcreteFontId;

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  tagline: string;
  mode: "dark" | "light";
  defaultFont: ConcreteFontId;
  themeColor: string;
  previewBg: string;
  previewAccent: string;
  previewText: string;
  previewCard: string;
}

export interface FontDefinition {
  id: ConcreteFontId;
  name: string;
  sample: string;
  familyLabel: string;
  cssVar: string;
}

export const THEME_STORAGE_KEY = "sounday-theme";
export const FONT_STORAGE_KEY = "sounday-font";

export const DEFAULT_THEME_ID: ThemeId = "midnight";
export const DEFAULT_FONT_PREFERENCE: FontPreference = "theme";

export const THEMES: ThemeDefinition[] = [
  {
    id: "midnight",
    name: "まよなか",
    tagline: "ローズと夜のオーロラ",
    mode: "dark",
    defaultFont: "gothic",
    themeColor: "#060710",
    previewBg:
      "radial-gradient(circle at 20% 20%, rgba(244,63,94,0.55), transparent 60%), radial-gradient(circle at 85% 25%, rgba(99,102,241,0.55), transparent 60%), #070812",
    previewAccent: "linear-gradient(135deg, #fb7185, #a855f7)",
    previewText: "#f7f8fc",
    previewCard: "rgba(255, 255, 255, 0.14)",
  },
  {
    id: "yumekawa",
    name: "ゆめかわ",
    tagline: "ラベンダーとピーチの夢色",
    mode: "dark",
    defaultFont: "hachimaru",
    themeColor: "#1b1429",
    previewBg:
      "radial-gradient(circle at 20% 20%, rgba(244,114,182,0.5), transparent 60%), radial-gradient(circle at 85% 30%, rgba(167,139,250,0.5), transparent 60%), radial-gradient(circle at 50% 90%, rgba(94,234,212,0.35), transparent 60%), #1b1429",
    previewAccent: "linear-gradient(135deg, #f472b6, #c084fc, #5eead4)",
    previewText: "#fdf4ff",
    previewCard: "rgba(255, 240, 250, 0.18)",
  },
  {
    id: "kissa",
    name: "きっさてん",
    tagline: "深夜のレコードと暖色の灯り",
    mode: "dark",
    defaultFont: "mincho",
    themeColor: "#17110d",
    previewBg:
      "radial-gradient(circle at 22% 18%, rgba(217,119,6,0.45), transparent 60%), radial-gradient(circle at 85% 85%, rgba(180,83,9,0.38), transparent 60%), #17110d",
    previewAccent: "linear-gradient(135deg, #d97706, #b45309)",
    previewText: "#f7efe4",
    previewCard: "rgba(254, 243, 199, 0.12)",
  },
  {
    id: "shinkai",
    name: "しんかい",
    tagline: "深いブルーと透明なエメラルド",
    mode: "dark",
    defaultFont: "rock",
    themeColor: "#040d18",
    previewBg:
      "radial-gradient(circle at 20% 18%, rgba(14,165,233,0.48), transparent 60%), radial-gradient(circle at 82% 28%, rgba(16,185,129,0.42), transparent 60%), #040d18",
    previewAccent: "linear-gradient(135deg, #0ea5e9, #10b981)",
    previewText: "#ecfeff",
    previewCard: "rgba(186, 230, 253, 0.14)",
  },
  {
    id: "asahi",
    name: "あさひ",
    tagline: "朝の光とすりガラスの日記帳",
    mode: "light",
    defaultFont: "decol",
    themeColor: "#fdfbf6",
    previewBg:
      "radial-gradient(circle at 18% 15%, rgba(253,186,116,0.52), transparent 60%), radial-gradient(circle at 85% 22%, rgba(167,243,208,0.48), transparent 60%), #fdfbf6",
    previewAccent: "linear-gradient(135deg, #ea580c, #f59e0b)",
    previewText: "#2c241e",
    previewCard: "rgba(255, 255, 255, 0.78)",
  },
  {
    id: "yurucafe",
    name: "ゆるかふぇ",
    tagline: "クリームとココアのはちみつ色",
    mode: "light",
    defaultFont: "maru",
    themeColor: "#fdfbf2",
    previewBg:
      "radial-gradient(circle at 50% 0%, rgba(242,210,122,0.28), transparent 65%), #fdfbf2",
    previewAccent: "#f2cb63",
    previewText: "#5e412c",
    previewCard: "rgba(255, 254, 249, 0.9)",
  },
  {
    id: "retro",
    name: "れとろ",
    tagline: "ネオングリーンと8bitゲーム風",
    mode: "dark",
    defaultFont: "dot",
    themeColor: "#0b0f12",
    previewBg:
      "radial-gradient(circle at 18% 18%, rgba(34,197,94,0.38), transparent 58%), radial-gradient(circle at 85% 85%, rgba(232,121,249,0.32), transparent 58%), #0b0f12",
    previewAccent: "linear-gradient(135deg, #22c55e, #06b6d4)",
    previewText: "#dcfce7",
    previewCard: "rgba(16, 28, 26, 0.85)",
  },
];

export const FONTS: FontDefinition[] = [
  {
    id: "gothic",
    name: "ごしっく",
    sample: "でいず・あるばむ",
    familyLabel: "標準モダン",
    cssVar: "var(--font-geist), var(--font-noto-jp), sans-serif",
  },
  {
    id: "maru",
    name: "まるもじ",
    sample: "でいず・あるばむ",
    familyLabel: "やわらか丸ゴシック",
    cssVar: "var(--font-zen-maru), var(--font-noto-jp), sans-serif",
  },
  {
    id: "mincho",
    name: "みんちょう",
    sample: "でいず・あるばむ",
    familyLabel: "しっとり文学系",
    cssVar: "var(--font-shippori), serif",
  },
  {
    id: "decol",
    name: "でこる",
    sample: "でいず・あるばむ",
    familyLabel: "くるんとカフェ装飾",
    cssVar: "var(--font-kaisei-decol), var(--font-shippori), serif",
  },
  {
    id: "yomogi",
    name: "てがき",
    sample: "でいず・あるばむ",
    familyLabel: "ペン書きノート風",
    cssVar: "var(--font-yomogi), var(--font-noto-jp), cursive",
  },
  {
    id: "hachimaru",
    name: "ゆるぽっぷ",
    sample: "でいず・あるばむ",
    familyLabel: "ぽってり手書き丸",
    cssVar: "var(--font-hachimaru), var(--font-zen-maru), sans-serif",
  },
  {
    id: "pop",
    name: "もちぽっぷ",
    sample: "でいず・あるばむ",
    familyLabel: "太めステッカー風",
    cssVar: "var(--font-mochiy-pop), var(--font-zen-maru), sans-serif",
  },
  {
    id: "rock",
    name: "ろっく",
    sample: "でいず・あるばむ",
    familyLabel: "キレのあるバンド系",
    cssVar: "var(--font-rocknroll), var(--font-noto-jp), sans-serif",
  },
  {
    id: "dot",
    name: "どっと",
    sample: "でいず・あるばむ",
    familyLabel: "8bitレトロゲーム",
    cssVar: "var(--font-dot), monospace",
  },
];

export function isThemeId(value: string | null | undefined): value is ThemeId {
  return THEMES.some((t) => t.id === value);
}

export function isFontPreference(
  value: string | null | undefined
): value is FontPreference {
  return value === "theme" || FONTS.some((f) => f.id === value);
}

export function getThemeDefinition(id: ThemeId): ThemeDefinition {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

export function getFontDefinition(id: ConcreteFontId): FontDefinition {
  return FONTS.find((f) => f.id === id) ?? FONTS[0];
}

export function resolveFontId(
  themeId: ThemeId,
  fontPreference: FontPreference
): ConcreteFontId {
  if (fontPreference === "theme") {
    return getThemeDefinition(themeId).defaultFont;
  }
  return fontPreference;
}

/**
 * Inline script executed in <head> before hydration to avoid theme/font flicker.
 */
export function buildThemeInitScript(): string {
  const themeMetaMap: Record<ThemeId, { mode: "dark" | "light"; defaultFont: ConcreteFontId; themeColor: string }> =
    THEMES.reduce(
      (acc, t) => {
        acc[t.id] = {
          mode: t.mode,
          defaultFont: t.defaultFont,
          themeColor: t.themeColor,
        };
        return acc;
      },
      {} as Record<ThemeId, { mode: "dark" | "light"; defaultFont: ConcreteFontId; themeColor: string }>
    );

  const validFonts = FONTS.map((f) => f.id);

  return `(function(){try{var tm=${JSON.stringify(themeMetaMap)};var vf=${JSON.stringify(validFonts)};var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(!t||!tm[t])t=${JSON.stringify(DEFAULT_THEME_ID)};var f=localStorage.getItem(${JSON.stringify(FONT_STORAGE_KEY)});var rf=(f&&f!=='theme'&&vf.indexOf(f)!==-1)?f:tm[t].defaultFont;var r=document.documentElement;r.dataset.theme=t;r.dataset.themeMode=tm[t].mode;r.dataset.font=rf;var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',tm[t].themeColor);}catch(e){}})();`;
}
