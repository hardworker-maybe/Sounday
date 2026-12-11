"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useI18n } from "@/components/i18n/I18nProvider";
import {
  formatDateWithWeekday,
  formatYearMonth,
  getWeekdayLabels,
} from "@/lib/i18n/format";
import { getIntlLocale } from "@/lib/i18n/config";

interface LiquidCalendarModalProps {
  isOpen: boolean;
  selectedDate: string; // YYYY-MM-DD
  todayIso: string;
  songCountByDate: Map<string, number>;
  onlyRecordedDates?: boolean;
  onSelectDate: (isoDate: string) => void;
  onClose: () => void;
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(
    day
  ).padStart(2, "0")}`;
}

export function LiquidCalendarModal({
  isOpen,
  selectedDate,
  todayIso,
  songCountByDate,
  onlyRecordedDates = false,
  onSelectDate,
  onClose,
}: LiquidCalendarModalProps) {
  const { locale, t } = useI18n();
  const initialRef = selectedDate || todayIso;
  const [viewYear, setViewYear] = useState<number>(() =>
    Number(initialRef.slice(0, 4)) || new Date().getFullYear()
  );
  const [viewMonth, setViewMonth] = useState<number>(() =>
    (Number(initialRef.slice(5, 7)) || new Date().getMonth() + 1) - 1
  );

  const weekdays = useMemo(() => getWeekdayLabels(locale), [locale]);

  const monthShortLabel = useMemo(() => {
    const d = new Date(Date.UTC(viewYear, viewMonth, 1, 12, 0, 0));
    return new Intl.DateTimeFormat(getIntlLocale(locale), {
      month: locale === "ja" ? "numeric" : "short",
      timeZone: "UTC",
    })
      .format(d)
      .replace(/月$/, "");
  }, [viewYear, viewMonth, locale]);

  // Sync calendar month whenever opened
  useEffect(() => {
    if (!isOpen) return;
    const base = selectedDate || todayIso;
    const y = Number(base.slice(0, 4));
    const m = Number(base.slice(5, 7));
    if (y && m) {
      queueMicrotask(() => {
        setViewYear(y);
        setViewMonth(m - 1);
      });
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, selectedDate, todayIso, onClose]);

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [viewYear, viewMonth]);

  const monthStats = useMemo(() => {
    const prefix = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-`;
    let days = 0;
    let totalSongs = 0;
    for (const [date, count] of songCountByDate.entries()) {
      if (date.startsWith(prefix) && count > 0) {
        days++;
        totalSongs += count;
      }
    }
    return { days, totalSongs };
  }, [viewYear, viewMonth, songCountByDate]);

  if (!isOpen) return null;

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    onSelectDate(todayIso);
    onClose();
  };

  const canJumpToday =
    !onlyRecordedDates || (songCountByDate.get(todayIso) ?? 0) > 0;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/55 backdrop-blur-md sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t("calendar.ariaLabel")}
    >
      <div
        className="liquid-sheet relative w-full max-w-sm overflow-hidden rounded-t-[32px] p-5 pb-7 sm:rounded-[32px] sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="mb-3 flex justify-center sm:hidden">
          <div className="h-1 w-10 rounded-full bg-white/25" />
        </div>

        {/* Month Navigation Header */}
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label={t("calendar.prevMonthAria")}
              className="liquid-pill flex h-9 w-9 items-center justify-center rounded-full text-white transition active:scale-90 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <h2 className="min-w-[118px] text-center text-base font-bold tracking-tight text-white tabular-nums">
              {formatYearMonth(viewYear, viewMonth, locale)}
            </h2>

            <button
              type="button"
              onClick={handleNextMonth}
              aria-label={t("calendar.nextMonthAria")}
              className="liquid-pill flex h-9 w-9 items-center justify-center rounded-full text-white transition active:scale-90 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {canJumpToday && (
              <button
                type="button"
                onClick={handleJumpToday}
                className="liquid-pill rounded-full px-3 py-1.5 text-xs font-semibold text-rose-200 transition active:scale-95 cursor-pointer"
              >
                {t("calendar.today")}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t("calendar.closeAria")}
              className="liquid-pill flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Weekday Labels */}
        <div className="mb-2 grid grid-cols-7 text-center text-[11px] font-semibold">
          {weekdays.map((day, idx) => (
            <div
              key={`${day}-${idx}`}
              className={
                idx === 0
                  ? "text-rose-300/80"
                  : idx === 6
                    ? "text-sky-300/80"
                    : "text-white/45"
              }
            >
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-1.5">
          {calendarCells.map((day, idx) => {
            if (day === null) {
              return <div key={`empty-${idx}`} className="aspect-square" />;
            }

            const iso = toIsoDate(viewYear, viewMonth, day);
            const count = songCountByDate.get(iso) ?? 0;
            const isSelected = iso === selectedDate;
            const isToday = iso === todayIso;
            const isDisabled = onlyRecordedDates && count === 0;
            const dotCount = count >= 5 ? 3 : count >= 3 ? 2 : count >= 1 ? 1 : 0;

            return (
              <button
                key={iso}
                type="button"
                disabled={isDisabled}
                onClick={() => {
                  if (isDisabled) return;
                  onSelectDate(iso);
                  onClose();
                }}
                aria-label={`${formatDateWithWeekday(iso, locale)}${
                  count > 0 ? ` (${t("common.songsUnit", { count })})` : ""
                }`}
                className={`relative flex aspect-square flex-col items-center justify-center rounded-2xl text-sm font-semibold tabular-nums transition ${
                  isDisabled
                    ? "cursor-not-allowed text-white/30"
                    : isSelected
                      ? "liquid-pill-active active:scale-90 cursor-pointer"
                      : count > 0
                        ? "border border-white/18 bg-white/[0.11] text-white hover:bg-white/[0.2] active:scale-90 cursor-pointer"
                        : isToday
                          ? "border border-rose-400/60 bg-rose-500/12 text-rose-200 hover:bg-rose-500/20 active:scale-90 cursor-pointer"
                          : "text-white/60 hover:bg-white/[0.08] hover:text-white active:scale-90 cursor-pointer"
                }`}
              >
                <span className="leading-none">{day}</span>

                {/* Glowing song count indicator dots */}
                <span className="mt-1 flex h-1.5 items-center gap-[2.5px]">
                  {dotCount > 0
                    ? Array.from({ length: dotCount }).map((_, i) => (
                        <span
                          key={i}
                          className={`h-1 w-1 rounded-full ${
                            isSelected
                              ? "bg-rose-500"
                              : "bg-rose-400 shadow-[0_0_6px_rgba(251,113,133,0.9)]"
                          }`}
                        />
                      ))
                    : isToday &&
                      !isSelected && (
                        <span className="h-1 w-1 rounded-full bg-white/60" />
                      )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Footer Month Summary */}
        <div className="mt-4 flex items-center justify-between border-t border-white/12 pt-3.5 text-xs text-white/65">
          <span>
            {t("calendar.monthSummaryPrefix", { month: monthShortLabel })}
            <strong className="ml-1 font-bold text-white tabular-nums">
              {t("common.daysUnit", { count: monthStats.days })}
            </strong>
            <span className="mx-1 text-white/35">·</span>
            <strong className="font-bold text-white tabular-nums">
              {t("common.songsUnit", { count: monthStats.totalSongs })}
            </strong>
          </span>

          <span className="inline-flex items-center gap-1.5 text-[11px] text-white/55">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-400 shadow-[0_0_6px_rgba(251,113,133,0.9)]" />
            {t("calendar.hasRecords")}
          </span>
        </div>
      </div>
    </div>
  );
}
