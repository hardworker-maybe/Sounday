"use client";

import { useMemo } from "react";
import {
  Crown,
  Disc3,
  Pause,
  Play,
  Shuffle,
  Sparkles,
  Star,
} from "lucide-react";
import { useI18n } from "@/components/i18n/I18nProvider";
import { getLatestRatedFavorites } from "@/lib/songTrack";
import type { SongLog } from "@/types/song";

interface FavoritesViewProps {
  songs: SongLog[];
  playingSongId: string | null;
  isAudioPlaying: boolean;
  onSelectSong: (song: SongLog) => void;
  onQuickPlay: (song: SongLog) => void;
  onTogglePlay: () => void;
  onStartDigestPlay: (list: SongLog[]) => void;
}

function getGradientFromTitle(title: string): string {
  const palettes = [
    "from-rose-400/75 via-fuchsia-500/50 to-indigo-600/80",
    "from-amber-400/75 via-rose-500/50 to-purple-600/80",
    "from-cyan-400/75 via-blue-500/50 to-violet-600/80",
    "from-emerald-400/75 via-teal-500/50 to-sky-600/80",
    "from-violet-400/75 via-purple-500/50 to-pink-600/80",
  ];
  let hash = 0;
  for (let i = 0; i < title.length; i++) {
    hash = (hash * 31 + title.charCodeAt(i)) % palettes.length;
  }
  return palettes[Math.abs(hash) % palettes.length];
}

function shuffleSongs(list: SongLog[]): SongLog[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function PlayingEqualizer({ gold = false }: { gold?: boolean }) {
  const barClass = gold ? "bg-amber-300" : "bg-rose-400";
  return (
    <span
      className="inline-flex h-3 items-end gap-[2px] shrink-0"
      aria-hidden="true"
    >
      <span
        className={`h-1.5 w-[2px] animate-bounce rounded-full ${barClass} [animation-delay:-0.3s]`}
      />
      <span
        className={`h-3 w-[2px] animate-bounce rounded-full ${barClass} [animation-delay:-0.15s]`}
      />
      <span
        className={`h-2 w-[2px] animate-bounce rounded-full ${barClass}`}
      />
    </span>
  );
}

interface ShelfRecordItemProps {
  song: SongLog;
  repeatCount?: number;
  tier: "gold" | "classic";
  isCurrentlyPlaying: boolean;
  onSelect: (song: SongLog) => void;
  onQuickPlay: (song: SongLog) => void;
}

function ShelfRecordItem({
  song,
  repeatCount,
  tier,
  isCurrentlyPlaying,
  onSelect,
  onQuickPlay,
}: ShelfRecordItemProps) {
  const { t } = useI18n();
  const isGold = tier === "gold";
  const fallbackGradient = getGradientFromTitle(song.title);

  const handlePlayClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (song.preview_url) {
      onQuickPlay(song);
    } else {
      onSelect(song);
    }
  };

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
      {/* Jacket + Peeking Vinyl area resting on the shelf */}
      <div className="relative px-2.5 pr-4 pt-1 pb-0 sm:px-3.5 sm:pr-5">
        <div className="relative aspect-square w-full">
          {/* Peeking Vinyl Record behind sleeve */}
          <div
            aria-hidden="true"
            className={`vinyl-disc pointer-events-none absolute top-[6%] bottom-[6%] right-0 aspect-square rounded-full transition-transform duration-500 ease-out ${
              isCurrentlyPlaying
                ? "translate-x-[26%] animate-[spin_7s_linear_infinite]"
                : isGold
                ? "translate-x-[13%] group-hover:translate-x-[24%]"
                : "translate-x-[8%] group-hover:translate-x-[22%]"
            }`}
          >
            {/* Vinyl Center Label */}
            <div
              className={`absolute inset-[34%] rounded-full ring-1 ring-black/40 ${
                isGold
                  ? "bg-gradient-to-br from-amber-200 via-amber-400 to-yellow-600"
                  : "bg-gradient-to-br from-rose-400 via-fuchsia-500 to-indigo-500"
              }`}
            >
              <div className="absolute inset-[38%] rounded-full bg-zinc-950/90" />
            </div>
          </div>

          {/* Outer Jacket Frame (Gold special edition for ★5 / Crisp sleeve for ★4) */}
          <div
            className={`relative z-10 h-full w-full transition duration-300 ease-out group-hover:-translate-y-1.5 group-active:scale-[0.98] ${
              isGold
                ? "record-gold-frame rounded-[16px] p-[2.5px] sm:rounded-[18px]"
                : `rounded-[14px] sm:rounded-[16px] ${
                    isCurrentlyPlaying
                      ? "ring-2 ring-rose-400/85 shadow-[0_14px_30px_-10px_rgba(244,63,94,0.45)]"
                      : "ring-1 ring-white/22 shadow-[0_12px_24px_-10px_rgba(0,0,0,0.68)] group-hover:ring-white/40"
                  }`
            }`}
          >
            <div
              className={`relative h-full w-full overflow-hidden bg-black/35 ${
                isGold
                  ? "rounded-[14px] sm:rounded-[15.5px]"
                  : "rounded-[14px] sm:rounded-[16px]"
              }`}
            >
              {song.artwork_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={song.artwork_url}
                  alt={`${song.title} artwork`}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-[1.04]"
                />
              ) : (
                <div
                  className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${fallbackGradient}`}
                >
                  <Disc3 className="h-10 w-10 text-white/80 transition duration-500 group-hover:rotate-45" />
                </div>
              )}

              {/* Subtle sleeve gloss / cellophane sheen */}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/15 via-transparent to-white/15" />
              <div className="pointer-events-none absolute inset-0 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.34)]" />

              {/* ★5 Gold Corner Badge */}
              {isGold && (
                <div
                  data-keep-light-text
                  className="pointer-events-none absolute top-2 left-2 inline-flex items-center gap-0.5 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-bold tracking-wide text-amber-200 ring-1 ring-amber-300/60 backdrop-blur-md"
                >
                  <Star className="h-2.5 w-2.5 fill-amber-300 text-amber-300" />
                  5
                </div>
              )}

              {/* Repeat Count Corner Badge */}
              {repeatCount && repeatCount > 1 && (
                <div
                  data-keep-light-text
                  title={t("songs.repeatCountTitle", { count: repeatCount })}
                  className="pointer-events-none absolute top-2 right-2 inline-flex items-center rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white ring-1 ring-white/25 backdrop-blur-md tabular-nums"
                >
                  ×{repeatCount}
                </div>
              )}

              {/* Play / Pause Button */}
              {song.preview_url && (
                <button
                  type="button"
                  onClick={handlePlayClick}
                  aria-label={
                    isCurrentlyPlaying
                      ? t("common.pause")
                      : t("songs.previewSongAria", { title: song.title })
                  }
                  className={`absolute right-2 bottom-2 flex h-9 w-9 items-center justify-center rounded-full transition duration-200 active:scale-90 cursor-pointer ${
                    isCurrentlyPlaying
                      ? isGold
                        ? "opacity-100 bg-amber-400 text-zinc-950 shadow-lg shadow-amber-500/45 ring-1 ring-amber-100/80"
                        : "opacity-100 bg-rose-500 text-white shadow-lg shadow-rose-500/50 ring-1 ring-white/50"
                      : "opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 focus:opacity-100 bg-black/55 text-white ring-1 ring-white/35 backdrop-blur-xl hover:bg-white hover:text-zinc-950"
                  }`}
                >
                  {isCurrentlyPlaying ? (
                    <Pause className="h-3.5 w-3.5 fill-current" />
                  ) : (
                    <Play className="h-3.5 w-3.5 translate-x-0.5 fill-current" />
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Contact shadow where the jacket rests on the shelf */}
        <div
          aria-hidden="true"
          className="mx-auto mt-1 h-1.5 w-[86%] rounded-full bg-black/55 blur-[4px] transition-opacity duration-300 group-hover:opacity-45"
        />
      </div>

      {/* Continuous Record Shelf Ledge (connects horizontally across each row) */}
      <div
        aria-hidden="true"
        className={
          isGold ? "record-shelf-ledge-gold w-full" : "record-shelf-ledge w-full"
        }
      />

      {/* Nameplate below the shelf edge */}
      <div className="px-2.5 pt-2.5 sm:px-3.5">
        <div className="flex items-center gap-1.5">
          {isCurrentlyPlaying && <PlayingEqualizer gold={isGold} />}
          <h4
            className={`truncate text-[13px] font-bold leading-snug sm:text-sm ${
              isCurrentlyPlaying
                ? isGold
                  ? "text-amber-200"
                  : "text-rose-300"
                : "text-white/95"
            }`}
          >
            {song.title}
          </h4>
        </div>
        <p className="mt-0.5 truncate text-[11px] font-medium text-white/55 sm:text-xs">
          {song.artist || t("common.artistUnset")}
        </p>
      </div>
    </div>
  );
}

export function FavoritesView({
  songs,
  playingSongId,
  isAudioPlaying,
  onSelectSong,
  onQuickPlay,
  onTogglePlay,
  onStartDigestPlay,
}: FavoritesViewProps) {
  const { t } = useI18n();
  const {
    all: favoriteEntries,
    fiveStar: fiveStarEntries,
    fourStar: fourStarEntries,
  } = useMemo(() => getLatestRatedFavorites(songs), [songs]);

  const favorites = useMemo(
    () => favoriteEntries.map((e) => e.song),
    [favoriteEntries]
  );

  const fiveStarSongs = useMemo(
    () => fiveStarEntries.map((e) => e.song),
    [fiveStarEntries]
  );

  const fourStarSongs = useMemo(
    () => fourStarEntries.map((e) => e.song),
    [fourStarEntries]
  );

  const playableFavorites = useMemo(
    () => favorites.filter((s) => Boolean(s.preview_url)),
    [favorites]
  );

  const playableFiveStars = useMemo(
    () => fiveStarSongs.filter((s) => Boolean(s.preview_url)),
    [fiveStarSongs]
  );

  const playableFourStars = useMemo(
    () => fourStarSongs.filter((s) => Boolean(s.preview_url)),
    [fourStarSongs]
  );

  const activeFavoriteSong = useMemo(
    () =>
      playingSongId
        ? favorites.find((s) => s.id === playingSongId) ?? null
        : null,
    [favorites, playingSongId]
  );

  const isMedleyPlaying = Boolean(activeFavoriteSong && isAudioPlaying);

  const heroArtwork = useMemo(
    () =>
      activeFavoriteSong?.artwork_url ||
      fiveStarSongs.find((s) => s.artwork_url)?.artwork_url ||
      favorites.find((s) => s.artwork_url)?.artwork_url ||
      null,
    [activeFavoriteSong, fiveStarSongs, favorites]
  );

  const handleMainMedleyClick = () => {
    if (playableFavorites.length === 0) return;
    if (activeFavoriteSong) {
      onTogglePlay();
    } else {
      onStartDigestPlay(playableFavorites);
    }
  };

  const handleShuffleMedleyClick = () => {
    if (playableFavorites.length === 0) return;
    onStartDigestPlay(shuffleSongs(playableFavorites));
  };

  return (
    <div className="space-y-5">
      {/* ================================================================
          SHOWCASE HEADER (Record Shelf Banner + Oshikyoku Medley Controls)
         ================================================================ */}
      <section className="liquid-glass-strong relative overflow-hidden rounded-[28px] p-5 sm:p-6">
        {/* Ambient blurred jacket glow */}
        {heroArtwork && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-6 opacity-22 blur-3xl saturate-150"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={heroArtwork}
              alt=""
              className="h-full w-full object-cover"
            />
          </div>
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-amber-300/[0.08] via-transparent to-rose-400/[0.08]"
        />

        <div className="relative z-10 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-amber-300/18 ring-1 ring-amber-300/40">
                <Disc3
                  className={`h-4 w-4 text-amber-300 ${
                    isMedleyPlaying ? "animate-[spin_6s_linear_infinite]" : ""
                  }`}
                />
              </span>
              <h2 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
                {t("favorites.title")}
              </h2>
              <span className="rounded-full bg-white/12 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-white/85 ring-1 ring-white/15">
                BEST ★4–5
              </span>
            </div>

            <p className="mt-1.5 text-xs text-white/65">
              {t("favorites.subtitle")}
            </p>

            {/* Shelf Collection Counts */}
            {favorites.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/16 px-2.5 py-1 text-amber-200 ring-1 ring-amber-300/35 tabular-nums">
                  <Crown className="h-3 w-3 text-amber-300" />
                  {t("favorites.hallOfFameCount", {
                    count: fiveStarSongs.length,
                  })}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-white/80 ring-1 ring-white/15 tabular-nums">
                  <Star className="h-3 w-3 fill-amber-300/80 text-amber-300/80" />
                  {t("favorites.favoritesCount", {
                    count: fourStarSongs.length,
                  })}
                </span>
              </div>
            )}
          </div>

          {/* Oshikyoku Medley Playback Controls */}
          {favorites.length > 0 && (
            <div className="flex shrink-0 flex-col items-start gap-2 md:items-end">
              {playableFavorites.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleMainMedleyClick}
                    className="liquid-cta inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold text-white cursor-pointer sm:px-5"
                  >
                    {isMedleyPlaying ? (
                      <>
                        <Pause className="h-3.5 w-3.5 fill-current" />
                        {t("common.pause")}
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5 translate-x-0.5 fill-current" />
                        {t("favorites.medleyPlay")}
                      </>
                    )}
                  </button>

                  {playableFavorites.length >= 2 && (
                    <button
                      type="button"
                      onClick={handleShuffleMedleyClick}
                      title={t("favorites.shuffleTitle")}
                      className="liquid-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-2.5 text-xs font-semibold text-white/90 transition cursor-pointer"
                    >
                      <Shuffle className="h-3.5 w-3.5" />
                      {t("favorites.shuffle")}
                    </button>
                  )}
                </div>
              ) : (
                <span className="rounded-full bg-white/8 px-3.5 py-2 text-[11px] font-medium text-white/55 ring-1 ring-white/12">
                  {t("favorites.noPreviewHint")}
                </span>
              )}
            </div>
          )}
        </div>
      </section>

      {/* ================================================================
          EMPTY STATE
         ================================================================ */}
      {favorites.length === 0 ? (
        <div className="liquid-glass flex flex-col items-center justify-center rounded-[28px] px-5 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-300/12 ring-1 ring-amber-300/30">
            <Sparkles className="h-7 w-7 text-amber-300/80" />
          </div>
          <p className="mt-4 text-sm font-bold text-white/90">
            {t("favorites.emptyTitle")}
          </p>
          <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-white/55">
            {t("favorites.emptyDesc")}
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* ============================================================
              SHELF 1: ★5 殿堂入り (GOLD SPECIAL FRAME SHELF)
             ============================================================ */}
          {fiveStarSongs.length > 0 && (
            <section className="liquid-glass relative overflow-hidden rounded-[28px] pt-5 pb-6 sm:pt-6 sm:pb-7">
              {/* Warm champagne-gold top spotlight */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-amber-300/[0.12] via-amber-400/[0.04] to-transparent"
              />

              <div className="relative z-10 mb-5 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6">
                <div className="flex items-center gap-2">
                  <Crown className="h-4 w-4 text-amber-300" />
                  <h3 className="text-sm font-extrabold tracking-wide text-amber-200 sm:text-base">
                    {t("favorites.shelf5Title")}
                  </h3>
                  <span className="rounded-full bg-amber-400/18 px-2 py-0.5 text-[11px] font-bold text-amber-200 ring-1 ring-amber-300/35 tabular-nums">
                    {fiveStarSongs.length}
                  </span>
                </div>

                {playableFiveStars.length >= 2 && (
                  <button
                    type="button"
                    onClick={() => onStartDigestPlay(playableFiveStars)}
                    className="liquid-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold text-amber-200 cursor-pointer"
                  >
                    <Play className="h-3 w-3 translate-x-0.5 fill-current" />
                    {t("favorites.shelf5Medley")}
                  </button>
                )}
              </div>

              <div className="relative z-10 grid grid-cols-2 gap-x-0 gap-y-7 sm:grid-cols-3 md:grid-cols-4">
                {fiveStarEntries.map(({ song, count }) => (
                  <ShelfRecordItem
                    key={song.id}
                    song={song}
                    repeatCount={count}
                    tier="gold"
                    isCurrentlyPlaying={
                      playingSongId === song.id && isAudioPlaying
                    }
                    onSelect={onSelectSong}
                    onQuickPlay={onQuickPlay}
                  />
                ))}
              </div>
            </section>
          )}

          {/* ============================================================
              SHELF 2: ★4 お気に入り (CLASSIC RECORD SHELF)
             ============================================================ */}
          {fourStarSongs.length > 0 && (
            <section className="liquid-glass relative overflow-hidden rounded-[28px] pt-5 pb-6 sm:pt-6 sm:pb-7">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6">
                <div className="flex items-center gap-2">
                  <Star className="h-4 w-4 fill-amber-300/85 text-amber-300/85" />
                  <h3 className="text-sm font-bold tracking-wide text-white/90 sm:text-base">
                    {t("favorites.shelf4Title")}
                  </h3>
                  <span className="rounded-full bg-white/12 px-2 py-0.5 text-[11px] font-semibold text-white/80 tabular-nums">
                    {fourStarSongs.length}
                  </span>
                </div>

                {playableFourStars.length >= 2 && (
                  <button
                    type="button"
                    onClick={() => onStartDigestPlay(playableFourStars)}
                    className="liquid-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold text-white/85 cursor-pointer"
                  >
                    <Play className="h-3 w-3 translate-x-0.5 fill-current" />
                    {t("favorites.shelf4Medley")}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-x-0 gap-y-7 sm:grid-cols-3 md:grid-cols-4">
                {fourStarEntries.map(({ song, count }) => (
                  <ShelfRecordItem
                    key={song.id}
                    song={song}
                    repeatCount={count}
                    tier="classic"
                    isCurrentlyPlaying={
                      playingSongId === song.id && isAudioPlaying
                    }
                    onSelect={onSelectSong}
                    onQuickPlay={onQuickPlay}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
