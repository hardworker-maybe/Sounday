"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useI18n } from "@/components/i18n/I18nProvider";

export interface ControlledAudioPreview {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  isMuted: boolean;
  error: string | null;
  onTogglePlay: () => void;
  onSeek: (nextTime: number) => void;
  onToggleMute: () => void;
}

interface AudioPreviewPlayerProps {
  previewUrl: string;
  title?: string;
  compact?: boolean;
  controlled?: ControlledAudioPreview;
}

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function AudioPreviewPlayer({
  previewUrl,
  title,
  compact = false,
  controlled,
}: AudioPreviewPlayerProps) {
  const { t } = useI18n();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [localIsPlaying, setLocalIsPlaying] = useState(false);
  const [localCurrentTime, setLocalCurrentTime] = useState(0);
  const [localDuration, setLocalDuration] = useState(30);
  const [localIsMuted, setLocalIsMuted] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const isControlled = Boolean(controlled);

  useEffect(() => {
    if (isControlled) return;
    const audio = audioRef.current;
    if (!audio) return;

    audio.pause();
    audio.currentTime = 0;

    const handleTimeUpdate = () => setLocalCurrentTime(audio.currentTime);
    const handleLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setLocalDuration(audio.duration);
      }
    };
    const handleEnded = () => {
      setLocalIsPlaying(false);
      setLocalCurrentTime(0);
    };
    const handleError = () => {
      setLocalIsPlaying(false);
      setLocalError(t("player.loadError"));
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("error", handleError);

    return () => {
      audio.pause();
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("error", handleError);
    };
  }, [previewUrl, t, isControlled]);

  const isPlaying = controlled ? controlled.isPlaying : localIsPlaying;
  const currentTime = controlled ? controlled.currentTime : localCurrentTime;
  const duration = controlled ? controlled.duration : localDuration;
  const isMuted = controlled ? controlled.isMuted : localIsMuted;
  const error = controlled ? controlled.error : localError;

  const togglePlay = async () => {
    if (controlled) {
      controlled.onTogglePlay();
      return;
    }
    const audio = audioRef.current;
    if (!audio) return;
    setLocalError(null);

    if (localIsPlaying) {
      audio.pause();
      setLocalIsPlaying(false);
    } else {
      try {
        await audio.play();
        setLocalIsPlaying(true);
      } catch {
        setLocalError(t("player.playError"));
        setLocalIsPlaying(false);
      }
    }
  };

  const toggleMute = () => {
    if (controlled) {
      controlled.onToggleMute();
      return;
    }
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = !localIsMuted;
    setLocalIsMuted(!localIsMuted);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = Number(e.target.value);
    if (controlled) {
      controlled.onSeek(nextTime);
      return;
    }
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = nextTime;
    setLocalCurrentTime(nextTime);
  };

  const progress = duration > 0 ? Math.min((currentTime / duration) * 100, 100) : 0;

  return (
    <div
      className={`liquid-glass rounded-[22px] ${
        compact ? "px-3 py-2.5" : "p-3.5 sm:p-4"
      }`}
    >
      {!isControlled && (
        <audio ref={audioRef} src={previewUrl} preload="metadata" />
      )}

      <div className="flex items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={
            isPlaying
              ? t("common.pause")
              : t("player.previewSongAria", {
                  title: title ?? t("player.songFallback"),
                })
          }
          className="liquid-cta flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white cursor-pointer sm:h-11 sm:w-11"
        >
          {isPlaying ? (
            <Pause className="h-4.5 w-4.5 fill-current sm:h-5 sm:w-5" />
          ) : (
            <Play className="h-4.5 w-4.5 translate-x-0.5 fill-current sm:h-5 sm:w-5" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] text-zinc-400 sm:text-xs">
            <span className="truncate whitespace-nowrap font-medium text-zinc-200">
              {isPlaying ? t("player.playing30s") : t("player.preview30sLabel")}
            </span>
            <span className="shrink-0 whitespace-nowrap tabular-nums">
              {formatSeconds(currentTime)} / {formatSeconds(duration)}
            </span>
          </div>

          <div className="relative flex items-center">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-500 to-fuchsia-500 transition-[width] duration-100"
                style={{ width: `${progress}%` }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={duration || 30}
              step={0.1}
              value={currentTime}
              onChange={handleSeek}
              aria-label={t("player.seekAria")}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={toggleMute}
          aria-label={isMuted ? t("player.unmuteAria") : t("player.muteAria")}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-400 transition hover:bg-white/10 hover:text-white cursor-pointer"
        >
          {isMuted ? (
            <VolumeX className="h-4 w-4" />
          ) : (
            <Volume2 className="h-4 w-4" />
          )}
        </button>
      </div>

      {error && <p className="mt-2 text-xs text-rose-400">{error}</p>}
    </div>
  );
}
