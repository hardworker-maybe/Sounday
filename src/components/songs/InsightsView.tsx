"use client";

import { useMemo, useState } from "react";
import {
  Disc3,
  Download,
  Flame,
  Hash,
  Pause,
  Play,
  Shuffle,
  Sparkles,
  Star,
  TrendingUp,
  Upload,
} from "lucide-react";
import { useI18n } from "@/components/i18n/I18nProvider";
import type { SongLog, SongLogInput } from "@/types/song";
import { RecommendationsSection } from "./RecommendationsSection";
import { PeriodFilterBar, type PeriodFilter } from "./PeriodFilterBar";

interface InsightsViewProps {
  songs: SongLog[];
  monthSongs: SongLog[];
  periodFilter: PeriodFilter;
  currentMonth: string;
  availableMonths: string[];
  monthLabel: string;
  todayIso: string;
  playingSongId: string | null;
  isAudioPlaying: boolean;
  readOnly: boolean;
  onChangePeriod: (next: PeriodFilter) => void;
  onSelectSong: (song: SongLog) => void;
  onQuickPlay: (song: SongLog) => void;
  onPlayExternalSong: (song: SongLog, queue?: SongLog[]) => void;
  onQuickAddSong: (input: SongLogInput) => Promise<void> | void;
  onOpenMonthlyCard: () => void;
  onSelectTagFilter: (tag: string) => void;
  onTriggerExcelImport: () => void;
  onExportExcel: () => void;
}

function calculateStreak(songs: SongLog[]): number {
  const uniqueDates = Array.from(
    new Set(songs.map((s) => s.listened_date))
  ).sort((a, b) => b.localeCompare(a));
  if (uniqueDates.length === 0) return 0;

  let streak = 1;
  for (let i = 0; i < uniqueDates.length - 1; i++) {
    const curr = new Date(`${uniqueDates[i]}T00:00:00Z`);
    const prev = new Date(`${uniqueDates[i + 1]}T00:00:00Z`);
    const diffDays = Math.round(
      (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diffDays === 1) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

export function InsightsView({
  songs,
  monthSongs,
  periodFilter,
  currentMonth,
  availableMonths,
  monthLabel,
  todayIso,
  playingSongId,
  isAudioPlaying,
  readOnly,
  onChangePeriod,
  onSelectSong,
  onQuickPlay,
  onPlayExternalSong,
  onQuickAddSong,
  onOpenMonthlyCard,
  onSelectTagFilter,
  onTriggerExcelImport,
  onExportExcel,
}: InsightsViewProps) {
  const { t } = useI18n();
  const [randomSeed, setRandomSeed] = useState(0);

  const stats = useMemo(() => {
    const total = monthSongs.length;
    const days = new Set(monthSongs.map((s) => s.listened_date)).size;
    const rated = monthSongs.filter((s) => typeof s.rating === "number");
    const avgRating =
      rated.length > 0
        ? (
            rated.reduce((sum, s) => sum + (s.rating ?? 0), 0) / rated.length
          ).toFixed(1)
        : "—";
    const streak = calculateStreak(songs);
    return { total, days, avgRating, streak };
  }, [monthSongs, songs]);

  const topArtists = useMemo(() => {
    const map = new Map<string, { count: number; artwork: string | null }>();
    for (const s of monthSongs) {
      const name = s.artist?.trim();
      if (!name) continue;
      const existing = map.get(name);
      map.set(name, {
        count: (existing?.count ?? 0) + 1,
        artwork: existing?.artwork || s.artwork_url,
      });
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 5);
  }, [monthSongs]);

  const topTags = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of monthSongs) {
      for (const t of s.tags) {
        map.set(t, (map.get(t) ?? 0) + 1);
      }
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
  }, [monthSongs]);

  const rediscoverySong = useMemo(() => {
    if (songs.length === 0) return null;
    // Deterministic initial pick, reshuffled on button click
    const idx =
      randomSeed === 0
        ? Math.min(1, songs.length - 1)
        : (randomSeed * 7 + 3) % songs.length;
    return songs[idx];
  }, [songs, randomSeed]);

  const isRediscoveryPlaying =
    rediscoverySong !== null &&
    playingSongId === rediscoverySong.id &&
    isAudioPlaying;

  return (
    <div className="space-y-4">
      {/* Header + Period Filter + Monthly Share Card CTA */}
      <section className="liquid-glass-strong flex flex-col gap-3 rounded-[26px] p-4 sm:p-5">
        <h2 className="text-lg font-bold tracking-tight text-white sm:text-xl">
          {t("insights.title")}
        </h2>

        <PeriodFilterBar
          value={periodFilter}
          currentMonth={currentMonth}
          availableMonths={availableMonths}
          todayIso={todayIso}
          onChange={onChangePeriod}
        />

        {monthSongs.length > 0 && (
          <div className="pt-0.5">
            <button
              type="button"
              onClick={onOpenMonthlyCard}
              className="liquid-cta inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              {t("insights.createSummaryCard", { period: monthLabel })}
            </button>
          </div>
        )}
      </section>

      {/* 4 Summary Metric Tiles */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="liquid-glass rounded-[24px] p-4">
          <div className="text-[11px] font-semibold text-white/55">
            {t("insights.statSongs")}
          </div>
          <div className="mt-1.5 flex items-baseline gap-1">
            <span className="text-2xl font-bold text-white tabular-nums sm:text-3xl">
              {stats.total}
            </span>
            <span className="text-xs text-white/60">
              {t("insights.statSongsUnit")}
            </span>
          </div>
        </div>

        <div className="liquid-glass rounded-[24px] p-4">
          <div className="text-[11px] font-semibold text-white/55">
            {t("insights.statDays")}
          </div>
          <div className="mt-1.5 flex items-baseline gap-1">
            <span className="text-2xl font-bold text-white tabular-nums sm:text-3xl">
              {stats.days}
            </span>
            <span className="text-xs text-white/60">
              {t("insights.statDaysUnit")}
            </span>
          </div>
        </div>

        <div className="liquid-glass rounded-[24px] p-4">
          <div className="text-[11px] font-semibold text-white/55">
            {t("insights.statStreak")}
          </div>
          <div className="mt-1.5 flex items-center gap-1.5">
            <Flame className="h-5 w-5 text-rose-400" />
            <span className="text-2xl font-bold text-white tabular-nums sm:text-3xl">
              {stats.streak}
            </span>
            <span className="text-xs text-white/60">
              {t("insights.statDaysUnit")}
            </span>
          </div>
        </div>

        <div className="liquid-glass rounded-[24px] p-4">
          <div className="text-[11px] font-semibold text-white/55">
            {t("insights.statAvgRating")}
          </div>
          <div className="mt-1.5 flex items-center gap-1.5">
            <Star className="h-5 w-5 fill-amber-300 text-amber-300" />
            <span className="text-2xl font-bold text-white tabular-nums sm:text-3xl">
              {stats.avgRating}
            </span>
          </div>
        </div>
      </section>

      {/* Recommended Songs (Unheard Picks via iTunes Search API) */}
      <RecommendationsSection
        songs={songs}
        todayIso={todayIso}
        readOnly={readOnly}
        playingSongId={playingSongId}
        isAudioPlaying={isAudioPlaying}
        onSelectSong={onSelectSong}
        onPlayExternalSong={onPlayExternalSong}
        onAddSong={onQuickAddSong}
      />

      {/* Random Rediscovery + Top Artists/Tags */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Random Rediscovery Card */}
        {rediscoverySong && (
          <section className="liquid-glass-strong relative overflow-hidden rounded-[26px] p-5 lg:col-span-6">
            {rediscoverySong.artwork_url && (
              <div className="pointer-events-none absolute inset-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={rediscoverySong.artwork_url}
                  alt=""
                  className="h-full w-full scale-125 object-cover opacity-22 saturate-150 blur-3xl"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/40 to-black/25" />
              </div>
            )}

            <div className="relative flex h-full flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white ring-1 ring-white/20">
                  <Sparkles className="h-3 w-3 text-rose-300" />
                  Playback
                </span>
                <button
                  type="button"
                  onClick={() => setRandomSeed((s) => s + 1)}
                  className="liquid-pill inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold text-white transition active:scale-95 cursor-pointer"
                >
                  <Shuffle className="h-3 w-3" />
                  {t("insights.shuffle")}
                </button>
              </div>

              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => onSelectSong(rediscoverySong)}
                  className="relative h-24 w-24 shrink-0 overflow-hidden rounded-[20px] bg-black/40 shadow-xl ring-1 ring-white/25 cursor-pointer"
                >
                  {rediscoverySong.artwork_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={rediscoverySong.artwork_url}
                      alt={rediscoverySong.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-rose-500/60 to-indigo-600/60">
                      <Disc3 className="h-9 w-9 text-white/80" />
                    </div>
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-semibold text-white/60 tabular-nums">
                    {t("insights.discoveredOn", {
                      date: rediscoverySong.listened_date,
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectSong(rediscoverySong)}
                    className="mt-0.5 block w-full truncate text-left text-lg font-bold text-white hover:text-rose-200 cursor-pointer"
                  >
                    {rediscoverySong.title}
                  </button>
                  <p className="truncate text-xs text-white/70">
                    {rediscoverySong.artist || t("common.artistUnset")}
                  </p>
                  {rediscoverySong.memo && (
                    <p className="mt-1.5 line-clamp-2 text-xs text-white/65">
                      “{rediscoverySong.memo}”
                    </p>
                  )}

                  {rediscoverySong.preview_url && (
                    <button
                      type="button"
                      onClick={() => onQuickPlay(rediscoverySong)}
                      className="liquid-pill-active mt-3 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition active:scale-95 cursor-pointer"
                    >
                      {isRediscoveryPlaying ? (
                        <>
                          <Pause className="h-3.5 w-3.5 fill-current" />
                          {t("common.pause")}
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5 translate-x-0.5 fill-current" />
                          {t("common.preview30s")}
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Top Artists & Top Tags */}
        <section className="liquid-glass space-y-5 rounded-[26px] p-5 lg:col-span-6">
          <div>
            <div className="mb-3 flex items-center gap-1.5 text-xs font-bold text-white/80">
              <TrendingUp className="h-3.5 w-3.5 text-rose-300" />
              {t("insights.topArtistsTitle")}
            </div>
            {topArtists.length === 0 ? (
              <p className="text-xs text-white/50">
                {t("insights.noArtistsYet")}
              </p>
            ) : (
              <div className="space-y-2">
                {topArtists.map(([artist, info], idx) => (
                  <div
                    key={artist}
                    className="flex items-center justify-between gap-2 rounded-2xl bg-white/[0.05] px-3 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="w-4 text-center text-xs font-bold text-white/45 tabular-nums">
                        {idx + 1}
                      </span>
                      {info.artwork ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={info.artwork}
                          alt={artist}
                          className="h-7 w-7 shrink-0 rounded-full object-cover ring-1 ring-white/20"
                        />
                      ) : (
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10">
                          <Disc3 className="h-3.5 w-3.5 text-white/60" />
                        </div>
                      )}
                      <span className="truncate text-xs font-semibold text-white">
                        {artist}
                      </span>
                    </div>
                    <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold text-white/80 tabular-nums">
                      {t("common.songsUnit", { count: info.count })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {topTags.length > 0 && (
            <div>
              <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-white/80">
                <Hash className="h-3.5 w-3.5 text-fuchsia-300" />
                {t("insights.moodTagsTitle")}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {topTags.map(([tag, count]) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => onSelectTagFilter(tag)}
                    className="liquid-pill inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold text-white/90 transition active:scale-95 cursor-pointer"
                  >
                    #{tag}
                    <span className="text-[10px] text-white/55 tabular-nums">
                      {count}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Excel Backup & Import */}
      {!readOnly && (
        <section className="liquid-glass flex flex-wrap items-center justify-between gap-3 rounded-[24px] px-5 py-4">
          <div>
            <div className="text-sm font-bold text-white">
              {t("insights.excelTitle")}
            </div>
            <p className="mt-0.5 text-xs text-white/60">
              {t("insights.excelDesc")}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTriggerExcelImport}
              className="liquid-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-white transition active:scale-95 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              {t("insights.excelImport")}
            </button>
            <button
              type="button"
              onClick={onExportExcel}
              className="liquid-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-white transition active:scale-95 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              {t("insights.excelExport")}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
