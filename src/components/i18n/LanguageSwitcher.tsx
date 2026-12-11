"use client";

import { Check, Globe, Loader2 } from "lucide-react";
import { LOCALE_META, SUPPORTED_LOCALES, type Locale } from "@/lib/i18n/config";
import { useI18n } from "./I18nProvider";

interface LanguageSwitcherProps {
  variant?: "grid" | "compact";
  className?: string;
}

export function LanguageSwitcher({
  variant = "grid",
  className = "",
}: LanguageSwitcherProps) {
  const { locale, setLocale, isSwitching, t } = useI18n();

  if (variant === "compact") {
    return (
      <div
        className={`inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.05] p-1 ${className}`}
        role="group"
        aria-label={t("common.language")}
      >
        {SUPPORTED_LOCALES.map((code: Locale) => {
          const meta = LOCALE_META[code];
          const active = locale === code;
          return (
            <button
              key={code}
              type="button"
              disabled={isSwitching}
              onClick={() => void setLocale(code)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                active
                  ? "bg-white text-zinc-950 shadow-sm"
                  : "text-white/65 hover:text-white"
              }`}
              title={meta.nativeName}
            >
              {meta.shortLabel}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="mb-2 flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-white/80">
          <Globe className="h-3.5 w-3.5 text-sky-300" />
          {t("common.language")}
        </span>
        {isSwitching && (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-white/60" />
        )}
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {SUPPORTED_LOCALES.map((code: Locale) => {
          const meta = LOCALE_META[code];
          const active = locale === code;
          return (
            <button
              key={code}
              type="button"
              disabled={isSwitching}
              onClick={() => void setLocale(code)}
              className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                active
                  ? "bg-white/20 text-white ring-1 ring-white/40"
                  : "bg-white/[0.06] text-white/75 hover:bg-white/[0.12] hover:text-white"
              }`}
            >
              <span>{meta.nativeName}</span>
              {active && <Check className="h-3.5 w-3.5 text-emerald-300" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
