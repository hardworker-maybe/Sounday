"use client";

import { Disc3, Lock, MessageSquareText, Pause, Play, Star } from "lucide-react";
import { useI18n } from "@/components/i18n/I18nProvider";
import type { SongLog, ViewMode } from "@/types/song";

interface SongCardProps {
  song: SongLog;
  viewMode: ViewMode | "immersive";
  indexInDay?: number;
  repeatCount?: number;
  isCurrentlyPlaying?: boolean;
  onSelect: (song: SongLog) => void;
  onQuickPlay?: (song: SongLog) => void;
}

function getGradientFromTitle(title: string): string {
  const palettes = [
    "from-rose-400/70 via-fuchsia-500/45 to-indigo-600/75",
    "from-amber-400/70 via-rose-500/45 to-purple-600/75",
    "from-cyan-400/70 via-blue-500/45 to-violet-600/75",
    "from-emerald-400/70 via-teal-500/45 to-sky-600/75",
    "from-violet-400/70 via-purple-500/45 to-pink-600/75",
  ];
  let hash = 0;
  for (let i = 0; i < title.length; i++) {
    hash = (hash * 31 + title.charCodeAt(i)) % palettes.length;
  }
  return palettes[Math.abs(hash) % palettes.length];
}

function PlayingEqualizer() {
  return (
    <span
      className="inline-flex h-3 items-end gap-[2px] shrink-0"
      aria-hidden="true"
    >
      <span className="h-1.5 w-[2px] animate-bounce rounded-full bg-rose-400 [animation-delay:-0.3s]" />
      <span className="h-3 w-[2px] animate-bounce rounded-full bg-rose-400 [animation-delay:-0.15s]" />
      <span className="h-2 w-[2px] animate-bounce rounded-full bg-rose-400" />
    </span>
  );
}

export function SongCard({
  song,
  viewMode,
  indexInDay,
  repeatCount,
  isCurrentlyPlaying = false,
  onSelect,
  onQuickPlay,
}: SongCardProps) {
  const { t } = useI18n();
  const fallbackGradient = getGradientFromTitle(song.title);

  const handlePlayClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (song.preview_url && onQuickPlay) {
      onQuickPlay(song);
    } else {
      onSelect(song);
    }
  };

  // ==============================================================
  // 1 & 2. CLEAN MINIMAL APPLE MUSIC JACKET (Immersive & Gallery)
  // Unobstructed square artwork on top, crisp title & artist below
  // ==============================================================
  if (viewMode === "immersive" || viewMode === "gallery") {
    const isGallery = viewMode === "gallery";

    return (
      <div
        role="button"
        tabIndex={0}
        onClick={() => onSelect(song)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelect(song);
          }
        }}
        className="group flex flex-col text-left cursor-pointer focus:outline-none"
      >
        {/* Pure, unobstructed square album artwork */}
        <div
          className={`relative aspect-square w-full overflow-hidden rounded-[20px] bg-black/30 transition duration-300 ease-out group-hover:-translate-y-1 group-active:scale-[0.98] sm:rounded-[22px] ${
            isCurrentlyPlaying
              ? "ring-2 ring-rose-400/80 shadow-[0_14px_34px_-10px_rgba(244,63,94,0.45)]"
              : "ring-1 ring-white/18 shadow-[0_12px_28px_-12px_rgba(0,0,0,0.65)] group-hover:ring-white/35 group-hover:shadow-[0_18px_36px_-12px_rgba(0,0,0,0.75)]"
          }`}
        >
          {song.artwork_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={song.artwork_url}
              alt={`${song.title} artwork`}
              loading="lazy"
              className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <div
              className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${fallbackGradient}`}
            >
              <Disc3 className="h-11 w-11 text-white/80 transition duration-500 group-hover:rotate-45" />
            </div>
          )}

          {/* Subtle glass top-edge specular sheen */}
          <div className="pointer-events-none absolute inset-0 rounded-[20px] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.3)] sm:rounded-[22px]" />

          {/* Repeat count badge when grouped (e.g. Gallery) */}
          {repeatCount && repeatCount > 1 && (
            <div
              data-keep-light-text
              title={t("songs.repeatCountTitle", { count: repeatCount })}
              className="pointer-events-none absolute top-2 right-2 inline-flex items-center rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white ring-1 ring-white/25 backdrop-blur-md tabular-nums"
            >
              ×{repeatCount}
            </div>
          )}

          {/* Hover-only (or active-playing) Liquid Glass Play button */}
          {song.preview_url && (
            <button
              type="button"
              onClick={handlePlayClick}
              aria-label={
                isCurrentlyPlaying
                  ? t("common.pause")
                  : t("songs.previewSongAria", { title: song.title })
              }
              className={`absolute right-2.5 bottom-2.5 flex h-10 w-10 items-center justify-center rounded-full transition duration-200 active:scale-90 cursor-pointer ${
                isCurrentlyPlaying
                  ? "opacity-100 bg-rose-500 text-white shadow-lg shadow-rose-500/50 ring-1 ring-white/50"
                  : "opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 focus:opacity-100 bg-black/50 text-white ring-1 ring-white/35 backdrop-blur-xl hover:bg-white hover:text-zinc-950"
              }`}
            >
              {isCurrentlyPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="h-4 w-4 translate-x-0.5 fill-current" />
              )}
            </button>
          )}
        </div>

        {/* Clean separated typography below artwork */}
        <div className="mt-2.5 px-0.5">
          <div className="flex items-center justify-between gap-1.5">
            <h3
              className={`truncate font-semibold tracking-tight transition ${
                isGallery ? "text-xs sm:text-[13px]" : "text-[13px] sm:text-sm"
              } ${
                isCurrentlyPlaying
                  ? "text-rose-200"
                  : "text-white/95 group-hover:text-white"
              }`}
            >
              {song.title}
            </h3>

            <div className="flex shrink-0 items-center gap-1">
              {isCurrentlyPlaying && <PlayingEqualizer />}
              {!song.is_public && <Lock className="h-3 w-3 text-white/45" />}
            </div>
          </div>

          <div className="mt-0.5 flex items-center justify-between gap-2">
            <p className="truncate text-xs text-white/60">
              {song.artist || t("common.artistUnset")}
            </p>

            {song.rating ? (
              <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-amber-300/90 tabular-nums">
                <Star className="h-2.5 w-2.5 fill-amber-300 text-amber-300" />
                {song.rating}
              </span>
            ) : isGallery ? (
              <span className="shrink-0 text-[10px] text-white/40 tabular-nums">
                {song.listened_date.slice(5)}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  // ==============================================================
  // 3. COMPACT DATE LIST ROW — Liquid Glass Row + Instant Play
  // ==============================================================
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(song)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(song);
        }
      }}
      className={`liquid-card group flex w-full items-center gap-3 rounded-[20px] p-2 pr-3.5 text-left active:scale-[0.99] cursor-pointer ${
        isCurrentlyPlaying ? "ring-1 ring-rose-400/60" : ""
      }`}
    >
      {typeof indexInDay === "number" && (
        <span className="hidden w-5 shrink-0 text-center text-xs font-semibold tabular-nums text-white/45 sm:inline-block">
          {indexInDay + 1}
        </span>
      )}

      <button
        type="button"
        onClick={handlePlayClick}
        aria-label={
          song.preview_url
            ? isCurrentlyPlaying
              ? t("common.pause")
              : t("songs.previewSongAria", { title: song.title })
            : t("songs.songDetailAria", { title: song.title })
        }
        className="relative h-11 w-11 shrink-0 overflow-hidden rounded-[14px] bg-black/30 shadow-md ring-1 ring-white/20 cursor-pointer"
      >
        {song.artwork_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={song.artwork_url}
            alt={`${song.title} artwork`}
            loading="lazy"
            className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
          />
        ) : (
          <div
            className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${fallbackGradient}`}
          >
            <Disc3 className="h-5 w-5 text-white/80" />
          </div>
        )}
        {song.preview_url && (
          <div
            className={`absolute inset-0 flex items-center justify-center bg-black/45 transition ${
              isCurrentlyPlaying
                ? "opacity-100"
                : "opacity-0 group-hover:opacity-100"
            }`}
          >
            {isCurrentlyPlaying ? (
              <Pause className="h-4 w-4 fill-white text-white" />
            ) : (
              <Play className="h-4 w-4 translate-x-0.5 fill-white text-white" />
            )}
          </div>
        )}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <h3 className="truncate text-sm font-semibold text-white">
            {song.title}
          </h3>
          {isCurrentlyPlaying && <PlayingEqualizer />}
          {!song.is_public && (
            <Lock className="h-3 w-3 shrink-0 text-white/50" />
          )}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-white/65">
          <span className="truncate">
            {song.artist || t("common.artistUnset")}
          </span>
          {song.tags.slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="hidden rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-white/80 sm:inline-block"
            >
              #{tag}
            </span>
          ))}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {repeatCount && repeatCount > 1 && (
          <span
            title={t("songs.repeatCountTitle", { count: repeatCount })}
            className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-white/75 ring-1 ring-white/15 tabular-nums"
          >
            ×{repeatCount}
          </span>
        )}
        {song.memo && (
          <span
            className="hidden text-white/60 sm:inline-flex"
            title={t("songs.hasMemoTitle")}
          >
            <MessageSquareText className="h-3.5 w-3.5" />
          </span>
        )}
        {song.rating ? (
          <div className="flex items-center gap-0.5 rounded-full bg-amber-300/20 px-2 py-0.5 text-xs font-bold text-amber-200 ring-1 ring-amber-300/30">
            <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
            <span className="tabular-nums">{song.rating}</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
