"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { SongLog } from "@/types/song";
import { useI18n } from "@/components/i18n/I18nProvider";

interface UseUnifiedAudioPlayerOptions {
  audioRef: RefObject<HTMLAudioElement | null>;
  song: SongLog | null;
  isPlaying: boolean;
  hasNext: boolean;
  onNext: () => void;
  onPlayingStateChange: (playing: boolean) => void;
}

export function useUnifiedAudioPlayer({
  audioRef,
  song,
  isPlaying,
  hasNext,
  onNext,
  onPlayingStateChange,
}: UseUnifiedAudioPlayerOptions) {
  const { t } = useI18n();
  const pendingSeekRef = useRef<number | null>(null);
  const isPlayingRef = useRef(isPlaying);
  const loadedKeyRef = useRef<string | null>(null);

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(30);
  const [isMuted, setIsMuted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  // Load new track or clear when song changes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!song?.preview_url) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      loadedKeyRef.current = null;
      pendingSeekRef.current = null;
      queueMicrotask(() => {
        setCurrentTime(0);
        setDuration(30);
        setError(null);
      });
      return;
    }

    const trackKey = `${song.id}::${song.preview_url}`;
    if (loadedKeyRef.current === trackKey) return;

    loadedKeyRef.current = trackKey;
    audio.src = song.preview_url;
    audio.muted = isMuted;
    const initialTime = pendingSeekRef.current ?? 0;
    audio.currentTime = initialTime;

    queueMicrotask(() => {
      setCurrentTime(initialTime);
      setDuration(30);
      setError(null);
    });

    if (isPlayingRef.current) {
      audio.play().catch(() => {
        setError(t("player.playError"));
        onPlayingStateChange(false);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [song?.id, song?.preview_url]);

  // Sync play/pause state
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !song?.preview_url) return;

    if (isPlaying) {
      queueMicrotask(() => setError(null));
      audio.play().catch(() => {
        setError(t("player.playError"));
        onPlayingStateChange(false);
      });
    } else {
      audio.pause();
    }
  }, [audioRef, isPlaying, song?.preview_url, onPlayingStateChange, t]);

  // Audio event listeners
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };

    const handleLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
      if (pendingSeekRef.current !== null) {
        const clamped = Math.min(
          Math.max(pendingSeekRef.current, 0),
          Number.isFinite(audio.duration) && audio.duration > 0
            ? audio.duration
            : 30
        );
        audio.currentTime = clamped;
        setCurrentTime(clamped);
        pendingSeekRef.current = null;
      }
    };

    const handleEnded = () => {
      setCurrentTime(0);
      if (hasNext) {
        onNext();
      } else {
        onPlayingStateChange(false);
      }
    };

    const handleError = () => {
      if (!audio.getAttribute("src")) return;
      setError(t("player.loadError"));
      onPlayingStateChange(false);
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("error", handleError);

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("error", handleError);
    };
  }, [audioRef, hasNext, onNext, onPlayingStateChange, t]);

  const seek = useCallback(
    (nextTime: number, forSongId?: string) => {
      const audio = audioRef.current;
      const isSameLoadedTrack =
        !forSongId || (song?.id === forSongId && loadedKeyRef.current !== null);
      if (!audio || !isSameLoadedTrack) {
        pendingSeekRef.current = nextTime;
        setCurrentTime(nextTime);
        return;
      }
      if (audio.readyState >= 1) {
        audio.currentTime = nextTime;
        pendingSeekRef.current = null;
      } else {
        pendingSeekRef.current = nextTime;
      }
      setCurrentTime(nextTime);
    },
    [audioRef, song?.id]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (audioRef.current) {
        audioRef.current.muted = next;
      }
      return next;
    });
  }, [audioRef]);

  const progress =
    duration > 0 ? Math.min((currentTime / duration) * 100, 100) : 0;

  return {
    currentTime,
    duration,
    progress,
    isMuted,
    error,
    seek,
    toggleMute,
  };
}
