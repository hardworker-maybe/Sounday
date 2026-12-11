"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Disc3,
  ExternalLink,
  Globe,
  Layers,
  Link2,
  Music2,
  Search,
  Share2,
  Sparkles,
  X,
} from "lucide-react";
import { useI18n } from "@/components/i18n/I18nProvider";
import { LiquidCalendarModal } from "@/components/songs/LiquidCalendarModal";
import { formatDateWithWeekday } from "@/lib/i18n/format";
import type { Profile, SongLog } from "@/types/song";
import type { ShareCardPayload } from "@/lib/shareCardCanvas";

interface ShareHubModalProps {
  isOpen: boolean;
  songs: SongLog[];
  monthSongs: SongLog[];
  selectedMonth: string;
  monthLabel: string;
  profile: Profile;
  onClose: () => void;
  onOpenCardStudio: (payload: ShareCardPayload, sharePath?: string) => void;
}

export function ShareHubModal({
  isOpen,
  songs,
  monthSongs,
  selectedMonth,
  monthLabel,
  profile,
  onClose,
  onOpenCardStudio,
}: ShareHubModalProps) {
  const { locale, t } = useI18n();
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [selectedSongId, setSelectedSongId] = useState<string>("");
  const [songQuery, setSongQuery] = useState<string>("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const todayIso = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
      now.getDate()
    ).padStart(2, "0")}`;
  }, []);

  const filteredSongs = useMemo(() => {
    const q = songQuery.trim().toLowerCase();
    if (!q) return songs.slice(0, 20);
    return songs
      .filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          (s.artist ?? "").toLowerCase().includes(q)
      )
      .slice(0, 20);
  }, [songs, songQuery]);

  const datesGrouped = useMemo(() => {
    const map = new Map<string, SongLog[]>();
    for (const s of songs) {
      if (!map.has(s.listened_date)) map.set(s.listened_date, []);
      map.get(s.listened_date)!.push(s);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [songs]);

  const songCountByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const [date, list] of datesGrouped) {
      map.set(date, list.length);
    }
    return map;
  }, [datesGrouped]);

  useEffect(() => {
    if (!isOpen) {
      queueMicrotask(() => setIsCalendarOpen(false));
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isCalendarOpen) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isCalendarOpen, onClose]);

  if (!isOpen) return null;

  const activeDayEntry =
    datesGrouped.find(([d]) => d === selectedDate) ?? datesGrouped[0];
  const activeDate = activeDayEntry?.[0] ?? "";
  const activeDaySongs = activeDayEntry?.[1] ?? [];
  const activeSingleSong =
    songs.find((s) => s.id === selectedSongId) ?? filteredSongs[0] ?? songs[0] ?? null;

  const copyPath = async (key: string, path: string) => {
    const fullUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${path}`
        : path;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2000);
    } catch {
      window.prompt(t("share.copyUrlPrompt"), fullUrl);
    }
  };

  const handleNativeUrlShare = async (title: string, text: string, path: string) => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}${path}`
        : path;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch {
        // User cancelled or unsupported
      }
    }
    await copyPath(path, path);
  };

  return (
    <>
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-md sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-hub-title"
    >
      <div
        className="liquid-sheet relative flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[32px] sm:rounded-[32px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="flex justify-center pt-2.5 sm:hidden">
          <div className="h-1 w-10 rounded-full bg-white/20" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="liquid-cta flex h-9 w-9 items-center justify-center rounded-2xl">
              <Share2 className="h-4 w-4" />
            </div>
            <div>
              <h2 id="share-hub-title" className="text-base font-bold text-white">
                {t("share.hubTitle")}
              </h2>
              <p className="text-xs text-zinc-400">
                {t("share.hubSubtitle")}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/5 text-zinc-400 transition hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 overflow-y-auto p-5 pb-7 sm:p-6">
          {/* 0. Single Song Share Section */}
          {songs.length > 0 && (
            <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Music2 className="h-4 w-4 text-rose-400" />
                  <h3 className="text-sm font-bold text-white">
                    {t("share.singleSectionTitle")}
                  </h3>
                </div>
                <span className="text-[11px] text-zinc-400">
                  {t("share.singleSectionSubtitle")}
                </span>
              </div>

              <div className="relative mt-3">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={songQuery}
                  onChange={(e) => setSongQuery(e.target.value)}
                  placeholder={t("share.singleSearchPlaceholder")}
                  className="liquid-input w-full rounded-xl py-2 pr-3 pl-8 text-xs text-white placeholder:text-zinc-500 focus:outline-none"
                />
              </div>

              <div className="no-scrollbar mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
                {filteredSongs.map((s) => {
                  const active = activeSingleSong?.id === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedSongId(s.id)}
                      className={`flex shrink-0 items-center gap-2 rounded-xl border px-2 py-1.5 text-left transition cursor-pointer ${
                        active
                          ? "liquid-pill-active"
                          : "liquid-pill text-zinc-300"
                      }`}
                    >
                      <div className="h-7 w-7 shrink-0 overflow-hidden rounded-lg bg-black/30">
                        {s.artwork_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={s.artwork_url}
                            alt={s.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <Disc3 className="h-3.5 w-3.5 opacity-60" />
                          </div>
                        )}
                      </div>
                      <div className="max-w-[130px] min-w-0">
                        <div className="truncate text-xs font-bold leading-tight">
                          {s.title}
                        </div>
                        <div className="truncate text-[10px] opacity-70">
                          {s.artist || "—"}
                        </div>
                      </div>
                    </button>
                  );
                })}
                {filteredSongs.length === 0 && (
                  <p className="py-2 text-xs text-zinc-400">
                    {t("share.noMatchingTracks")}
                  </p>
                )}
              </div>

              {activeSingleSong && (
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCardStudio(
                        {
                          mode: "single",
                          songs: [activeSingleSong],
                          title: activeSingleSong.title,
                          subtitle: activeSingleSong.artist ?? undefined,
                          dateLabel: activeSingleSong.listened_date,
                          username: profile.username,
                        },
                        `/share/${activeSingleSong.id}`
                      );
                    }}
                    className="liquid-cta flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {t("share.createSingleCard", {
                      title: activeSingleSong.title,
                    })}
                  </button>
                </div>
              )}
            </section>
          )}

          {/* 1. Daily Share Section */}
          <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-rose-400" />
                <h3 className="text-sm font-bold text-white">
                  {t("share.daySectionTitle")}
                </h3>
              </div>
              {activeDate && (
                <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-rose-300 tabular-nums">
                  {t("common.songsUnit", { count: activeDaySongs.length })}
                </span>
              )}
            </div>

            {datesGrouped.length === 0 ? (
              <p className="mt-3 text-xs text-zinc-400">
                {t("share.noRecordedSongsYet")}
              </p>
            ) : (
              <>
                {/* Single date picker pill that opens calendar */}
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => setIsCalendarOpen(true)}
                    className="liquid-pill group inline-flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-white transition active:scale-[0.99] cursor-pointer"
                  >
                    <span className="inline-flex min-w-0 items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-rose-300" />
                      <span className="truncate tabular-nums">
                        {formatDateWithWeekday(activeDate, locale)}
                      </span>
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-white/55 transition group-hover:translate-y-0.5 group-hover:text-white" />
                  </button>
                </div>

                {/* Selected day preview pill */}
                <div className="mt-3 rounded-xl bg-black/25 px-3 py-2 text-xs text-zinc-300">
                  <div className="line-clamp-2 leading-relaxed">
                    {activeDaySongs.map((s) => s.title).join(" / ")}
                  </div>
                </div>

                {/* Day share actions */}
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCardStudio(
                        {
                          mode: "day",
                          songs: activeDaySongs,
                          title: formatDateWithWeekday(activeDate, locale),
                          dateLabel: activeDate,
                          username: profile.username,
                        },
                        `/share/day/${activeDate}`
                      );
                    }}
                    className="liquid-cta flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {t("share.createShareCard")}
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        copyPath("day", `/share/day/${activeDate}`)
                      }
                      className="liquid-pill flex items-center justify-center gap-1 rounded-xl py-2.5 text-xs font-semibold text-white transition cursor-pointer"
                    >
                      {copiedKey === "day" ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          {t("common.copiedShort")}
                        </>
                      ) : (
                        <>
                          <Link2 className="h-3.5 w-3.5" />
                          {t("share.copyUrlShort")}
                        </>
                      )}
                    </button>

                    <Link
                      href={`/share/day/${activeDate}`}
                      onClick={onClose}
                      className="liquid-pill flex items-center justify-center gap-1 rounded-xl py-2.5 text-xs font-semibold text-white transition"
                    >
                      {t("common.open")}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </>
            )}
          </section>

          {/* 2. Monthly Recap Card */}
          <button
            type="button"
            disabled={monthSongs.length === 0}
            onClick={() => {
              onClose();
              onOpenCardStudio(
                {
                  mode: "month",
                  songs: monthSongs,
                  title: monthLabel,
                  dateLabel:
                    selectedMonth === "all"
                      ? "ALL TIME"
                      : selectedMonth.replace("-", "."),
                  username: profile.username,
                },
                `/u/${profile.username}`
              );
            }}
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left transition hover:border-rose-400/40 hover:bg-white/[0.06] disabled:opacity-50 cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-fuchsia-500/15 text-fuchsia-300">
                <Layers className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-white">
                  {t("share.createPeriodCard", { period: monthLabel })}
                </div>
                <div className="mt-0.5 text-xs text-zinc-400">
                  {t("share.periodCardDesc", { count: monthSongs.length })}
                </div>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-zinc-400" />
          </button>

          {/* 3. Public Profile Share */}
          <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
                <Globe className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-white">
                  {t("share.publicListTitle")}
                </div>
                <div className="truncate text-xs text-zinc-400">
                  /u/{profile.username}
                </div>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  handleNativeUrlShare(
                    t("share.publicShareTitle", {
                      name: profile.display_name || profile.username,
                    }),
                    t("share.publicShareText"),
                    `/u/${profile.username}`
                  )
                }
                className="liquid-pill flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold text-white transition cursor-pointer"
              >
                {copiedKey === `/u/${profile.username}` ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    {t("common.copied")}
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5" />
                    {t("share.sharePublicUrl")}
                  </>
                )}
              </button>

              <Link
                href={`/u/${profile.username}`}
                onClick={onClose}
                className="liquid-pill flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold text-white transition"
              >
                {t("share.viewPublicPage")}
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>

    <LiquidCalendarModal
      isOpen={isCalendarOpen}
      selectedDate={activeDate}
      todayIso={todayIso}
      songCountByDate={songCountByDate}
      onlyRecordedDates
      onSelectDate={(iso) => setSelectedDate(iso)}
      onClose={() => setIsCalendarOpen(false)}
    />
    </>
  );
}
