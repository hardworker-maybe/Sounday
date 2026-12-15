"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Disc3,
  Loader2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { useI18n } from "@/components/i18n/I18nProvider";
import { findSameDayDuplicate } from "@/lib/songTrack";
import type { SongLog, SongLogInput } from "@/types/song";
import type { RecommendedTrack } from "@/app/api/recommendations/route";

interface RecommendationsSectionProps {
  songs: SongLog[];
  todayIso: string;
  readOnly: boolean;
  playingSongId: string | null;
  isAudioPlaying: boolean;
  onSelectSong?: (song: SongLog) => void;
  onPlayExternalSong: (song: SongLog, queue?: SongLog[]) => void;
  onAddSong: (input: SongLogInput) => Promise<void> | void;
}

function recommendedTrackToSongLog(
  track: RecommendedTrack,
  todayIso: string
): SongLog {
  return {
    id: `discover-${track.trackId}`,
    user_id: "discover",
    listened_date: todayIso,
    title: track.title,
    artist: track.artist,
    artwork_url: track.artworkUrl || null,
    preview_url: track.previewUrl,
    external_url: track.externalUrl,
    rating: null,
    tags: track.genre ? [track.genre] : [],
    memo: track.reason || null,
    bpm: null,
    musical_key: null,
    is_public: true,
    created_at: `${todayIso}T00:00:00.000Z`,
  };
}

export function RecommendationsSection({
  songs,
  todayIso,
  readOnly,
  playingSongId,
  isAudioPlaying,
  onSelectSong,
  onPlayExternalSong,
  onAddSong,
}: RecommendationsSectionProps) {
  const { locale, t } = useI18n();
  const [seed, setSeed] = useState(0);
  const [tracks, setTracks] = useState<RecommendedTrack[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [addedIds, setAddedIds] = useState<Set<number>>(new Set());
  const [savingId, setSavingId] = useState<number | null>(null);

  // Extract weighted favorite artists & genres from user's history
  const profileSignals = useMemo(() => {
    const artistScores = new Map<string, number>();
    const genreScores = new Map<string, number>();
    const excludeTitles: string[] = [];

    for (const s of songs) {
      excludeTitles.push(s.title);
      const weight = s.rating ? s.rating : 2;
      if (s.artist?.trim()) {
        const key = s.artist.trim();
        artistScores.set(key, (artistScores.get(key) ?? 0) + weight);
      }
      for (const tag of s.tags) {
        genreScores.set(tag, (genreScores.get(tag) ?? 0) + weight);
      }
    }

    const artists = Array.from(artistScores.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => name)
      .slice(0, 12);

    const genres = Array.from(genreScores.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => name)
      .slice(0, 6);

    return { artists, genres, excludeTitles };
  }, [songs]);

  const fetchRecommendations = useCallback(
    async (nextSeed: number) => {
      setIsLoading(true);
      try {
        const res = await fetch("/api/recommendations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            artists: profileSignals.artists,
            genres: profileSignals.genres,
            excludeTitles: profileSignals.excludeTitles,
            seed: nextSeed,
            locale,
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          recommendations?: RecommendedTrack[];
        };
        setTracks(data.recommendations ?? []);
      } catch {
        setTracks([]);
      } finally {
        setIsLoading(false);
      }
    },
    [profileSignals, locale]
  );

  useEffect(() => {
    queueMicrotask(() => {
      void fetchRecommendations(seed);
    });
  }, [seed, fetchRecommendations]);

  const playableQueue = useMemo(
    () =>
      tracks
        .filter((t) => Boolean(t.previewUrl))
        .map((t) => recommendedTrackToSongLog(t, todayIso)),
    [tracks, todayIso]
  );

  const handleTogglePreview = (track: RecommendedTrack) => {
    if (!track.previewUrl) return;
    const playableSong = recommendedTrackToSongLog(track, todayIso);
    onPlayExternalSong(playableSong, playableQueue);
  };

  const handleQuickAdd = async (track: RecommendedTrack) => {
    setSavingId(track.trackId);
    try {
      await onAddSong({
        listened_date: todayIso,
        title: track.title,
        artist: track.artist,
        artwork_url: track.artworkUrl || null,
        preview_url: track.previewUrl,
        external_url: track.externalUrl,
        rating: null,
        tags: track.genre ? [track.genre] : [],
        memo: null,
        bpm: null,
        musical_key: null,
        is_public: true,
      });
      setAddedIds((prev) => new Set(prev).add(track.trackId));
    } finally {
      setSavingId(null);
    }
  };

  return (
    <section className="liquid-glass-strong rounded-[26px] p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 text-sm font-bold text-white">
            <Sparkles className="h-4 w-4 text-rose-300" />
            Discover
          </div>
          <p className="mt-0.5 text-xs text-white/55">
            {t("recommendations.subtitle")}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setSeed((s) => s + 1);
          }}
          disabled={isLoading}
          className="liquid-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-white transition active:scale-95 disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`}
          />
          {t("recommendations.refresh")}
        </button>
      </div>

      {isLoading && tracks.length === 0 ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-[20px] bg-white/[0.06]"
            />
          ))}
        </div>
      ) : tracks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-black/15 py-8 text-center text-xs text-white/60">
          {t("recommendations.empty")}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {tracks.map((track) => {
            const isPlaying =
              playingSongId === `discover-${track.trackId}` && isAudioPlaying;
            const isAdded =
              addedIds.has(track.trackId) ||
              Boolean(
                findSameDayDuplicate(songs, {
                  listened_date: todayIso,
                  title: track.title,
                  artist: track.artist,
                })
              );
            const isSaving = savingId === track.trackId;

            return (
              <div
                key={track.trackId}
                role="button"
                tabIndex={0}
                onClick={() =>
                  onSelectSong?.(recommendedTrackToSongLog(track, todayIso))
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectSong?.(recommendedTrackToSongLog(track, todayIso));
                  }
                }}
                className={`liquid-card flex items-center gap-3 rounded-[20px] p-2.5 pr-3 text-left transition hover:bg-white/[0.11] active:scale-[0.99] cursor-pointer focus:outline-none ${
                  isPlaying ? "ring-1 ring-rose-400/70" : ""
                }`}
              >
                {/* Artwork + 30s Preview Toggle */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleTogglePreview(track);
                  }}
                  disabled={!track.previewUrl}
                  aria-label={
                    isPlaying
                      ? t("recommendations.stopPreviewAria")
                      : t("recommendations.previewTrackAria", {
                          title: track.title,
                        })
                  }
                  className="group relative h-16 w-16 shrink-0 overflow-hidden rounded-[14px] bg-black/40 shadow-md ring-1 ring-white/20 cursor-pointer disabled:cursor-default"
                >
                  {track.artworkUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={track.artworkUrl}
                      alt={track.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-rose-500/50 to-indigo-600/50">
                      <Disc3 className="h-6 w-6 text-white/80" />
                    </div>
                  )}

                  {track.previewUrl && (
                    <div
                      className={`absolute inset-0 flex items-center justify-center bg-black/40 transition ${
                        isPlaying
                          ? "opacity-100"
                          : "opacity-0 group-hover:opacity-100"
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-full ${
                          isPlaying
                            ? "bg-rose-500 text-white"
                            : "bg-white/90 text-zinc-950"
                        }`}
                      >
                        {isPlaying ? (
                          <Pause className="h-3.5 w-3.5 fill-current" />
                        ) : (
                          <Play className="h-3.5 w-3.5 translate-x-0.5 fill-current" />
                        )}
                      </span>
                    </div>
                  )}
                </button>

                {/* Track Info & Reason */}
                <div className="min-w-0 flex-1">
                  <span className="inline-block max-w-full truncate rounded-full bg-rose-500/18 px-2 py-0.5 text-[10px] font-semibold text-rose-200 ring-1 ring-rose-400/25">
                    {track.reason}
                  </span>
                  <h3 className="mt-1 truncate text-sm font-bold text-white">
                    {track.title}
                  </h3>
                  <p className="truncate text-xs text-white/60">
                    {track.artist}
                  </p>
                </div>

                {/* One-Tap Add to Today */}
                {!readOnly && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleQuickAdd(track);
                    }}
                    disabled={isAdded || isSaving}
                    title={
                      isAdded
                        ? t("recommendations.addedTodayTitle")
                        : t("recommendations.addToTodayTitle")
                    }
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition active:scale-90 cursor-pointer ${
                      isAdded
                        ? "bg-emerald-500/25 text-emerald-300 ring-1 ring-emerald-400/40"
                        : "liquid-pill text-white hover:bg-white/20"
                    }`}
                  >
                    {isSaving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : isAdded ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
