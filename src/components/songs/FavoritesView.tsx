"use client";

import { useMemo } from "react";
import { Play, Sparkles, Star } from "lucide-react";
import type { SongLog } from "@/types/song";
import { SongCard } from "./SongCard";

interface FavoritesViewProps {
  songs: SongLog[];
  playingSongId: string | null;
  isAudioPlaying: boolean;
  onSelectSong: (song: SongLog) => void;
  onQuickPlay: (song: SongLog) => void;
  onStartDigestPlay: (list: SongLog[]) => void;
}

export function FavoritesView({
  songs,
  playingSongId,
  isAudioPlaying,
  onSelectSong,
  onQuickPlay,
  onStartDigestPlay,
}: FavoritesViewProps) {
  const favorites = useMemo(
    () =>
      songs
        .filter((s) => (s.rating ?? 0) >= 4)
        .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0)),
    [songs]
  );

  const playableFavorites = useMemo(
    () => favorites.filter((s) => Boolean(s.preview_url)),
    [favorites]
  );

  return (
    <div className="space-y-4">
      <section className="liquid-glass-strong flex flex-wrap items-center justify-between gap-3 rounded-[26px] p-4 sm:p-5">
        <div>
          <div className="flex items-center gap-2">
            <Star className="h-5 w-5 fill-amber-300 text-amber-300" />
            <h2 className="text-lg font-bold tracking-tight text-white sm:text-xl">
              お気に入り（★4〜5）
            </h2>
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold text-white/90 tabular-nums">
              {favorites.length}曲
            </span>
          </div>
          <p className="mt-1 text-xs text-white/60">
            特に刺さった曲だけを集めたマイ・ベストコレクション
          </p>
        </div>

        {playableFavorites.length > 0 && (
          <button
            type="button"
            onClick={() => onStartDigestPlay(playableFavorites)}
            className="liquid-cta inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 translate-x-0.5 fill-current" />
            30秒ダイジェスト連続試聴
          </button>
        )}
      </section>

      {favorites.length === 0 ? (
        <div className="liquid-glass flex flex-col items-center justify-center rounded-[28px] px-5 py-16 text-center">
          <Sparkles className="h-10 w-10 text-amber-300/60" />
          <p className="mt-3 text-sm font-semibold text-white/90">
            まだ★4〜★5の曲がありません
          </p>
          <p className="mt-1 text-xs text-white/55">
            曲の詳細画面から「編集」で★4や★5を付けると、ここに自動でコレクションされます
          </p>
        </div>
      ) : (
        <div className="liquid-glass rounded-[28px] p-4 sm:p-6">
          <div className="grid grid-cols-2 gap-x-3.5 gap-y-5 sm:grid-cols-3 md:grid-cols-4">
            {favorites.map((song) => (
              <SongCard
                key={song.id}
                song={song}
                viewMode="gallery"
                isCurrentlyPlaying={
                  playingSongId === song.id && isAudioPlaying
                }
                onSelect={onSelectSong}
                onQuickPlay={onQuickPlay}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
