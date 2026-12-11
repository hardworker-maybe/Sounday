"use client";

import { useEffect, useRef, useState } from "react";
import {
  Disc3,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  X,
} from "lucide-react";
import type { SongLog } from "@/types/song";
import { useI18n } from "@/components/i18n/I18nProvider";

interface FloatingMiniPlayerProps {
  song: SongLog | null;
  isPlaying: boolean;
  hasPrev: boolean;
  hasNext: boolean;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onOpenDetail: (song: SongLog) => void;
  onClose: () => void;
  onPlayingStateChange: (playing: boolean) => void;
}

export function FloatingMiniPlayer({
  song,
  isPlaying,
  hasPrev,
  hasNext,
  onTogglePlay,
  onPrev,
  onNext,
  onOpenDetail,
  onClose,
  onPlayingStateChange,
}: FloatingMiniPlayerProps) {
  const { t } = useI18n();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [progress, setProgress] = useState(0);

  // Load new track when song changes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !song?.preview_url) return;

    audio.src = song.preview_url;
    audio.currentTime = 0;
    setProgress(0);

    if (isPlaying) {
      audio.play().catch(() => {
        onPlayingStateChange(false);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [song?.id, song?.preview_url]);

  // Sync play/pause toggle
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !song?.preview_url) return;

    if (isPlaying) {
      audio.play().catch(() => {
        onPlayingStateChange(false);
      });
    } else {
      audio.pause();
    }
  }, [isPlaying, song?.preview_url, onPlayingStateChange]);

  // Audio listeners
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      if (audio.duration > 0) {
        setProgress(Math.min((audio.currentTime / audio.duration) * 100, 100));
      }
    };
    const handleEnded = () => {
      setProgress(0);
      if (hasNext) {
        onNext();
      } else {
        onPlayingStateChange(false);
      }
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("ended", handleEnded);
    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("ended", handleEnded);
    };
  }, [hasNext, onNext, onPlayingStateChange]);

  if (!song || !song.preview_url) return null;

  return (
    <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+78px)] z-40 px-3 lg:bottom-5 lg:left-[264px] lg:right-0">
      <audio ref={audioRef} preload="none" />

      <div className="liquid-glass-strong relative mx-auto max-w-xl overflow-hidden rounded-full px-2.5 py-2 pr-3 shadow-2xl">
        {/* Subtle progress bar along the bottom edge */}
        <div className="pointer-events-none absolute inset-x-6 bottom-0 h-[2.5px] overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-rose-400 via-fuchsia-400 to-indigo-400 transition-[width] duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Artwork + Song Info (click to open detail modal) */}
          <button
            type="button"
            onClick={() => onOpenDetail(song)}
            className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
          >
            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-black/40 shadow-md ring-1 ring-white/25">
              {song.artwork_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={song.artwork_url}
                  alt={song.title}
                  className={`h-full w-full object-cover ${
                    isPlaying ? "animate-[spin_14s_linear_infinite]" : ""
                  }`}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-rose-500/60 to-indigo-600/60">
                  <Disc3 className="h-5 w-5 text-white" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-bold text-white sm:text-sm">
                {song.title}
              </div>
              <div className="truncate text-[11px] text-white/65">
                {song.artist || t("player.preview30sLabel")}
              </div>
            </div>
          </button>

          {/* Controls */}
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onPrev}
              disabled={!hasPrev}
              aria-label={t("player.prevTrackAria")}
              className="hidden h-8 w-8 items-center justify-center rounded-full text-white/80 transition hover:bg-white/12 hover:text-white disabled:opacity-30 cursor-pointer sm:flex"
            >
              <SkipBack className="h-4 w-4 fill-current" />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? t("common.pause") : t("common.play")}
              className="liquid-pill-active flex h-9 w-9 items-center justify-center rounded-full transition active:scale-95 cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="h-4 w-4 translate-x-0.5 fill-current" />
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              disabled={!hasNext}
              aria-label={t("player.nextTrackAria")}
              className="flex h-8 w-8 items-center justify-center rounded-full text-white/80 transition hover:bg-white/12 hover:text-white disabled:opacity-30 cursor-pointer"
            >
              <SkipForward className="h-4 w-4 fill-current" />
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label={t("player.closePlayerAria")}
              className="flex h-7 w-7 items-center justify-center rounded-full text-white/55 transition hover:bg-white/12 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
