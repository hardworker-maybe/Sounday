"use client";

import { useEffect } from "react";
import { Check, Palette, Sparkles, Type, X } from "lucide-react";
import { FONTS, THEMES } from "@/lib/themes";
import { useTheme } from "@/components/theme/ThemeProvider";
import { useI18n } from "@/components/i18n/I18nProvider";
import {
  getFontFamilyForLocale,
  LOCALE_FONT_IDS,
  normalizeFontIdForLocale,
} from "@/lib/i18n/localeFonts";
import {
  getLocalizedFontMeta,
  getLocalizedThemeMeta,
} from "@/lib/i18n/themeLabels";

interface ThemeStudioModalProps {
  open: boolean;
  onClose: () => void;
}

export function ThemeStudioModal({ open, onClose }: ThemeStudioModalProps) {
  const { locale, t } = useI18n();
  const {
    themeId,
    theme,
    fontPreference,
    resolvedFontId,
    setThemeId,
    setFontPreference,
  } = useTheme();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const activeThemeMeta = getLocalizedThemeMeta(theme.id, t);
  const recommendedFontId = normalizeFontIdForLocale(theme.defaultFont, locale);
  const effectiveFontId = normalizeFontIdForLocale(resolvedFontId, locale);
  const recommendedFontMeta = getLocalizedFontMeta(recommendedFontId, t);
  const resolvedFontMeta = getLocalizedFontMeta(effectiveFontId, t);
  const localeFontIds = LOCALE_FONT_IDS[locale];
  const visibleFonts = FONTS.filter((f) => localeFontIds.includes(f.id));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("theme.modalAria")}
        className="liquid-sheet flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-t-[28px] sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="liquid-cta flex h-8 w-8 shrink-0 items-center justify-center rounded-full">
              <Palette className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white">
                {t("theme.title")}
              </h2>
              <p className="truncate text-[11px] text-white/55">
                {t("theme.subtitle")}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/80 transition hover:bg-white/20 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto px-5 py-4 space-y-6">
          {/* Section 1: Theme */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-bold text-white/85">
                <Sparkles className="h-3.5 w-3.5 text-rose-300" />
                {t("theme.themesHeading")}
              </h3>
              <span className="text-[11px] text-white/50">
                {t("theme.selectedLabel", { name: activeThemeMeta.name })}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {THEMES.map((item) => {
                const selected = item.id === themeId;
                const itemMeta = getLocalizedThemeMeta(item.id, t);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setThemeId(item.id)}
                    className={`group relative flex flex-col overflow-hidden rounded-2xl border p-2 text-left transition active:scale-[0.98] cursor-pointer ${
                      selected
                        ? "border-rose-400/80 ring-2 ring-rose-400/40"
                        : "border-white/15 hover:border-white/30"
                    }`}
                    style={{
                      background: item.previewBg,
                      color: item.previewText,
                    }}
                  >
                    {/* Mini App Thumbnail */}
                    <div className="mb-2 flex items-center justify-between gap-1.5">
                      <span
                        className="h-3.5 w-3.5 rounded-full shadow-sm"
                        style={{ background: item.previewAccent }}
                      />
                      <span
                        className="rounded-full px-1.5 py-0.5 text-[9px] font-bold"
                        style={{
                          background: item.previewCard,
                          color: item.previewText,
                        }}
                      >
                        {item.mode === "light"
                          ? t("theme.modeLight")
                          : t("theme.modeDark")}
                      </span>
                    </div>

                    {/* Mini Glass Card Preview */}
                    <div
                      className="mb-2.5 rounded-xl p-2"
                      style={{
                        background: item.previewCard,
                        border:
                          item.mode === "light"
                            ? "1px solid rgba(107,76,53,0.16)"
                            : "1px solid rgba(255,255,255,0.18)",
                      }}
                    >
                      <div
                        className="h-1.5 w-3/4 rounded-full opacity-85"
                        style={{ background: item.previewText }}
                      />
                      <div
                        className="mt-1.5 h-1 w-1/2 rounded-full opacity-45"
                        style={{ background: item.previewText }}
                      />
                    </div>

                    <div className="mt-auto flex items-center justify-between gap-1">
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold leading-tight">
                          {itemMeta.name}
                        </div>
                        <div className="truncate text-[10px] opacity-70 mt-0.5">
                          {itemMeta.tagline}
                        </div>
                      </div>
                      {selected && (
                        <span
                          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full shadow-sm"
                          style={{
                            background: item.previewAccent,
                            color:
                              item.id === "yurucafe" ||
                              item.id === "yumekawa" ||
                              item.id === "shinkai" ||
                              item.id === "retro"
                                ? "#1c1917"
                                : "#ffffff",
                          }}
                        >
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Section 2: Font */}
          <section className="space-y-3 border-t border-white/10 pt-5">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-bold text-white/85">
                <Type className="h-3.5 w-3.5 text-sky-300" />
                {t("theme.fontHeading")}
              </h3>
              <span className="text-[11px] text-white/50">
                {fontPreference === "theme"
                  ? t("theme.fontAutoSelected", {
                      name: recommendedFontMeta.name,
                    })
                  : resolvedFontMeta.name}
              </span>
            </div>

            {/* Auto / Match Theme Option */}
            <button
              type="button"
              onClick={() => setFontPreference("theme")}
              className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition cursor-pointer ${
                fontPreference === "theme"
                  ? "liquid-pill-active"
                  : "border-white/15 bg-white/[0.05] text-white/85 hover:bg-white/10"
              }`}
            >
              <div className="min-w-0">
                <div className="text-xs font-bold">
                  {t("theme.fontAutoTitle")}
                </div>
                <div className="text-[10px] opacity-75">
                  {t("theme.fontAutoDesc", {
                    theme: activeThemeMeta.name,
                    font: recommendedFontMeta.name,
                  })}
                </div>
              </div>
              {fontPreference === "theme" && (
                <Check className="h-4 w-4 shrink-0" />
              )}
            </button>

            {/* Individual Font Cards */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {visibleFonts.map((font) => {
                const selected =
                  fontPreference !== "theme" && effectiveFontId === font.id;
                const fontMeta = getLocalizedFontMeta(font.id, t);
                const fontFamily = getFontFamilyForLocale(font.id, locale);
                return (
                  <button
                    key={font.id}
                    type="button"
                    onClick={() => setFontPreference(font.id)}
                    className={`flex flex-col rounded-2xl border px-3 py-2.5 text-left transition active:scale-[0.98] cursor-pointer ${
                      selected
                        ? "liquid-pill-active"
                        : "border-white/15 bg-white/[0.05] text-white/90 hover:bg-white/10"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="text-xs font-bold"
                        style={{ fontFamily }}
                      >
                        {fontMeta.name}
                      </span>
                      {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </div>
                    <div
                      className="mt-1 truncate text-sm leading-snug opacity-90"
                      style={{ fontFamily }}
                    >
                      {fontMeta.sample}
                    </div>
                    <div className="mt-1 truncate text-[10px] opacity-55">
                      {fontMeta.familyLabel}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="border-t border-white/10 px-5 py-3 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="liquid-cta rounded-full px-5 py-2 text-xs font-bold cursor-pointer"
          >
            {t("common.done")}
          </button>
        </div>
      </div>
    </div>
  );
}
