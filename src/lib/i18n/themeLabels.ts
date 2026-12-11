import type { Translator } from "@/lib/i18n/dictionaries";
import type { ConcreteFontId, ThemeId } from "@/lib/themes";

export function getLocalizedThemeMeta(
  id: ThemeId,
  t: Translator
): { name: string; tagline: string } {
  switch (id) {
    case "midnight":
      return { name: t("theme.midnightName"), tagline: t("theme.midnightTagline") };
    case "yumekawa":
      return { name: t("theme.yumekawaName"), tagline: t("theme.yumekawaTagline") };
    case "kissa":
      return { name: t("theme.kissaName"), tagline: t("theme.kissaTagline") };
    case "shinkai":
      return { name: t("theme.shinkaiName"), tagline: t("theme.shinkaiTagline") };
    case "asahi":
      return { name: t("theme.asahiName"), tagline: t("theme.asahiTagline") };
    case "yurucafe":
      return { name: t("theme.yurucafeName"), tagline: t("theme.yurucafeTagline") };
    case "retro":
      return { name: t("theme.retroName"), tagline: t("theme.retroTagline") };
  }
}

export function getLocalizedFontMeta(
  id: ConcreteFontId,
  t: Translator
): { name: string; familyLabel: string; sample: string } {
  const sample = t("theme.fontSample");
  switch (id) {
    case "gothic":
      return { name: t("theme.fontGothicName"), familyLabel: t("theme.fontGothicDesc"), sample };
    case "maru":
      return { name: t("theme.fontMaruName"), familyLabel: t("theme.fontMaruDesc"), sample };
    case "mincho":
      return { name: t("theme.fontMinchoName"), familyLabel: t("theme.fontMinchoDesc"), sample };
    case "decol":
      return { name: t("theme.fontDecolName"), familyLabel: t("theme.fontDecolDesc"), sample };
    case "yomogi":
      return { name: t("theme.fontYomogiName"), familyLabel: t("theme.fontYomogiDesc"), sample };
    case "hachimaru":
      return { name: t("theme.fontHachimaruName"), familyLabel: t("theme.fontHachimaruDesc"), sample };
    case "pop":
      return { name: t("theme.fontPopName"), familyLabel: t("theme.fontPopDesc"), sample };
    case "rock":
      return { name: t("theme.fontRockName"), familyLabel: t("theme.fontRockDesc"), sample };
    case "dot":
      return { name: t("theme.fontDotName"), familyLabel: t("theme.fontDotDesc"), sample };
  }
}
