"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarRange, Check, ChevronDown, X } from "lucide-react";
import { useI18n } from "@/components/i18n/I18nProvider";
import type { Locale } from "@/lib/i18n/config";
import type { Translator } from "@/lib/i18n/dictionaries";
import { formatYmString } from "@/lib/i18n/format";
import type { SongLog } from "@/types/song";

export type PeriodFilter =
  | { mode: "all" }
  | { mode: "thisMonth" }
  | { mode: "custom"; startDate: string; endDate: string };

export function getMonthRange(monthKey: string): {
  startDate: string;
  endDate: string;
} {
  const [yStr, mStr] = monthKey.split("-");
  const year = Number(yStr);
  const month = Number(mStr);
  const lastDay = new Date(year, month, 0).getDate();
  return {
    startDate: `${monthKey}-01`,
    endDate: `${monthKey}-${String(lastDay).padStart(2, "0")}`,
  };
}

function shiftDays(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const date = new Date(y, m - 1, d + deltaDays);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(date.getDate()).padStart(2, "0")}`;
}

function getPrevMonthKey(currentMonth: string): string {
  const [y, m] = currentMonth.split("-").map(Number);
  const date = new Date(y, m - 2, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0"
  )}`;
}

function isFullMonthRange(startDate: string, endDate: string): string | null {
  if (!startDate || !endDate) return null;
  const monthKey = startDate.slice(0, 7);
  if (!endDate.startsWith(monthKey)) return null;
  const { startDate: first, endDate: last } = getMonthRange(monthKey);
  if (startDate === first && endDate === last) {
    return monthKey;
  }
  return null;
}

function formatShortDate(iso: string): string {
  const [, m, d] = iso.split("-");
  if (!m || !d) return iso;
  return `${Number(m)}/${Number(d)}`;
}

export function formatMonthChip(monthKey: string, locale: Locale = "ja"): string {
  return formatYmString(monthKey, locale);
}

export function formatPeriodLabel(
  filter: PeriodFilter,
  currentMonth: string,
  options?: { explicitMonth?: boolean; locale?: Locale; t?: Translator }
): string {
  const locale = options?.locale ?? "ja";
  const t = options?.t;
  if (filter.mode === "all") return t ? t("period.allTime") : "全期間";
  if (filter.mode === "thisMonth") {
    return options?.explicitMonth
      ? formatMonthChip(currentMonth, locale)
      : t
        ? t("period.thisMonth")
        : "今月";
  }
  const fullMonth = isFullMonthRange(filter.startDate, filter.endDate);
  if (fullMonth) return formatMonthChip(fullMonth, locale);
  const sep = locale === "en" ? " – " : "〜";
  if (filter.startDate && filter.endDate) {
    return `${formatShortDate(filter.startDate)}${sep}${formatShortDate(
      filter.endDate
    )}`;
  }
  if (filter.startDate) return `${formatShortDate(filter.startDate)}${sep}`;
  if (filter.endDate) return `${sep}${formatShortDate(filter.endDate)}`;
  return t ? t("period.customRange") : "期間を指定";
}

export function formatPeriodDateStamp(
  filter: PeriodFilter,
  currentMonth: string
): string {
  if (filter.mode === "all") return "ALL TIME";
  if (filter.mode === "thisMonth") return currentMonth.replace("-", ".");
  const fullMonth = isFullMonthRange(filter.startDate, filter.endDate);
  if (fullMonth) return fullMonth.replace("-", ".");
  const s = filter.startDate ? filter.startDate.replaceAll("-", ".") : "";
  const e = filter.endDate ? filter.endDate.replaceAll("-", ".") : "";
  if (s && e) return `${s} - ${e}`;
  return s || e || "CUSTOM";
}

export function filterSongsByPeriod(
  songs: SongLog[],
  filter: PeriodFilter,
  currentMonth: string
): SongLog[] {
  if (filter.mode === "all") return songs;
  if (filter.mode === "thisMonth") {
    return songs.filter((s) => s.listened_date.startsWith(currentMonth));
  }
  return songs.filter((s) => {
    if (filter.startDate && s.listened_date < filter.startDate) return false;
    if (filter.endDate && s.listened_date > filter.endDate) return false;
    return true;
  });
}

interface PeriodFilterBarProps {
  value: PeriodFilter;
  currentMonth: string;
  availableMonths: string[];
  todayIso: string;
  onChange: (next: PeriodFilter) => void;
}

export function PeriodFilterBar({
  value,
  currentMonth,
  availableMonths,
  todayIso,
  onChange,
}: PeriodFilterBarProps) {
  const { locale, t } = useI18n();
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  const defaultRange = getMonthRange(currentMonth);
  const [draftStart, setDraftStart] = useState(
    value.mode === "custom" ? value.startDate : defaultRange.startDate
  );
  const [draftEnd, setDraftEnd] = useState(
    value.mode === "custom" ? value.endDate : todayIso
  );

  useEffect(() => {
    if (!isPickerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsPickerOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPickerOpen]);

  const openCustomPicker = () => {
    if (value.mode === "custom") {
      setDraftStart(value.startDate);
      setDraftEnd(value.endDate);
    } else {
      setDraftStart(defaultRange.startDate);
      setDraftEnd(todayIso);
    }
    setIsPickerOpen(true);
  };

  const applyCustomRange = () => {
    const start = draftStart;
    const end = draftEnd;
    if (start && end && start > end) {
      onChange({ mode: "custom", startDate: end, endDate: start });
    } else {
      onChange({ mode: "custom", startDate: start, endDate: end });
    }
    setIsPickerOpen(false);
  };

  const applyPresetRange = (startDate: string, endDate: string) => {
    setDraftStart(startDate);
    setDraftEnd(endDate);
    onChange({ mode: "custom", startDate, endDate });
    setIsPickerOpen(false);
  };

  const selectQuickMonth = (monthKey: string) => {
    if (monthKey === currentMonth) {
      onChange({ mode: "thisMonth" });
    } else {
      const range = getMonthRange(monthKey);
      setDraftStart(range.startDate);
      setDraftEnd(range.endDate);
      onChange({
        mode: "custom",
        startDate: range.startDate,
        endDate: range.endDate,
      });
    }
    setIsPickerOpen(false);
  };

  const customButtonLabel =
    value.mode === "custom"
      ? formatPeriodLabel(value, currentMonth, { locale, t })
      : t("period.customRange");

  const prevMonthKey = getPrevMonthKey(currentMonth);
  const prevMonthRange = getMonthRange(prevMonthKey);

  const modalNode =
    isPickerOpen && typeof document !== "undefined"
      ? createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-md sm:items-center sm:p-4"
            onClick={() => setIsPickerOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label={t("period.customRange")}
          >
            <div
              className="liquid-sheet relative w-full max-w-sm overflow-hidden rounded-t-[32px] p-5 pb-7 sm:rounded-[32px] sm:p-6"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Mobile grab handle */}
              <div className="mb-3 flex justify-center sm:hidden">
                <div className="h-1 w-10 rounded-full bg-white/25" />
              </div>

              {/* Header */}
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CalendarRange className="h-4 w-4 text-rose-300" />
                  <h3 className="text-base font-bold text-white">
                    {t("period.customRange")}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPickerOpen(false)}
                  aria-label={t("common.close")}
                  className="liquid-pill flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Quick Presets */}
              <div className="mb-4">
                <div className="mb-2 text-[11px] font-semibold text-white/55">
                  {t("period.quickSelect")}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      applyPresetRange(shiftDays(todayIso, -6), todayIso)
                    }
                    className="liquid-pill whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-semibold text-white/90 transition cursor-pointer"
                  >
                    {t("period.last7Days")}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      applyPresetRange(shiftDays(todayIso, -29), todayIso)
                    }
                    className="liquid-pill whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-semibold text-white/90 transition cursor-pointer"
                  >
                    {t("period.last30Days")}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      applyPresetRange(
                        prevMonthRange.startDate,
                        prevMonthRange.endDate
                      )
                    }
                    className="liquid-pill whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-semibold text-white/90 transition cursor-pointer"
                  >
                    {t("period.lastMonth")}
                  </button>
                </div>
              </div>

              {/* Custom Date Inputs */}
              <div className="mb-4">
                <div className="mb-2 text-[11px] font-semibold text-white/55">
                  {t("period.pickByDate")}
                </div>
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                  <div className="min-w-0">
                    <label className="mb-1 block text-[10px] font-medium text-white/50">
                      {t("period.startDate")}
                    </label>
                    <input
                      type="date"
                      value={draftStart}
                      onChange={(e) => setDraftStart(e.target.value)}
                      className="liquid-input w-full rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                  <span className="pt-4 text-xs font-semibold text-white/45">
                    –
                  </span>
                  <div className="min-w-0">
                    <label className="mb-1 block text-[10px] font-medium text-white/50">
                      {t("period.endDate")}
                    </label>
                    <input
                      type="date"
                      value={draftEnd}
                      onChange={(e) => setDraftEnd(e.target.value)}
                      className="liquid-input w-full rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Recorded Months */}
              {availableMonths.length > 0 && (
                <div className="mb-5">
                  <div className="mb-2 text-[11px] font-semibold text-white/55">
                    {t("period.pickByMonth")}
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                    {availableMonths.map((month) => (
                      <button
                        key={month}
                        type="button"
                        onClick={() => selectQuickMonth(month)}
                        className="liquid-pill shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium text-white/90 transition cursor-pointer"
                      >
                        {formatMonthChip(month, locale)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setIsPickerOpen(false)}
                  className="liquid-pill inline-flex items-center justify-center whitespace-nowrap rounded-2xl px-4 py-2.5 text-xs font-semibold text-white/85 transition cursor-pointer"
                >
                  {t("common.cancel")}
                </button>
                <button
                  type="button"
                  onClick={applyCustomRange}
                  className="liquid-cta inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl px-4 py-2.5 text-xs font-bold text-white cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5 shrink-0" />
                  {t("period.applyRange")}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => {
            onChange({ mode: "all" });
            setIsPickerOpen(false);
          }}
          className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
            value.mode === "all"
              ? "liquid-pill-active"
              : "liquid-pill text-white/80"
          }`}
        >
          {t("period.allTime")}
        </button>

        <button
          type="button"
          onClick={() => {
            onChange({ mode: "thisMonth" });
            setIsPickerOpen(false);
          }}
          className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
            value.mode === "thisMonth"
              ? "liquid-pill-active"
              : "liquid-pill text-white/80"
          }`}
        >
          {t("period.thisMonth")}
        </button>

        <button
          type="button"
          onClick={openCustomPicker}
          aria-expanded={isPickerOpen}
          className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
            value.mode === "custom" || isPickerOpen
              ? "liquid-pill-active"
              : "liquid-pill text-white/80"
          }`}
        >
          <CalendarRange className="h-3.5 w-3.5 shrink-0" />
          <span>{customButtonLabel}</span>
          <ChevronDown
            className={`h-3.5 w-3.5 shrink-0 opacity-75 transition-transform duration-200 ${
              isPickerOpen ? "rotate-180" : ""
            }`}
          />
        </button>
      </div>

      {modalNode}
    </>
  );
}
