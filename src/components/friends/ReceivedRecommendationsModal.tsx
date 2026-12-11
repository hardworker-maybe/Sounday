"use client";

import { useEffect } from "react";
import {
  Disc3,
  ExternalLink,
  Gift,
  Pause,
  Play,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useI18n } from "@/components/i18n/I18nProvider";
import { getItunesCountryForLocale } from "@/lib/i18n/config";
import { formatRelativeTime as formatLocalizedRelativeTime } from "@/lib/i18n/format";
import type { SongLog } from "@/types/song";
import type { FriendRecommendation } from "@/types/friends";
import { ProfileAvatar } from "@/components/songs/AccountMenuModal";

interface ReceivedRecommendationsModalProps {
  isOpen: boolean;
  titleLabel?: string;
  recommendations: FriendRecommendation[];
  playingSongId: string | null;
  isAudioPlaying: boolean;
  onClose: () => void;
  onPlay: (rec: FriendRecommendation) => void;
  onAddToLog: (rec: FriendRecommendation) => void;
  onMarkRead: (recId: string) => void;
  onDelete: (recId: string) => void;
}

export function recToPlayableSong(rec: FriendRecommendation): SongLog {
  return {
    id: `rec-play-${rec.id}`,
    user_id: rec.sender_id,
    listened_date: rec.created_at.slice(0, 10),
    title: rec.title,
    artist: rec.artist,
    artwork_url: rec.artwork_url,
    preview_url: rec.preview_url,
    external_url: rec.external_url,
    rating: null,
    tags: [],
    memo: rec.message,
    bpm: null,
    musical_key: null,
    is_public: true,
    created_at: rec.created_at,
  };
}

export function ReceivedRecommendationsModal({
  isOpen,
  titleLabel,
  recommendations,
  playingSongId,
  isAudioPlaying,
  onClose,
  onPlay,
  onAddToLog,
  onMarkRead,
  onDelete,
}: ReceivedRecommendationsModalProps) {
  const { locale, t } = useI18n();
  const appleMusicCountry = getItunesCountryForLocale(locale).toLowerCase();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="liquid-glass-strong flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-t-[32px] sm:rounded-[32px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="liquid-cta flex h-8 w-8 items-center justify-center rounded-full text-white">
              <Gift className="h-4 w-4" />
            </span>
            <h2 className="text-sm font-bold text-white">
              {titleLabel || t("friends.receivedDefaultTitle")} (
              {recommendations.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/80 transition hover:bg-white/20 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-5 py-4">
          {recommendations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <Gift className="h-9 w-9 text-white/30" />
              <p className="mt-2.5 text-xs font-semibold text-white/65">
                {t("friends.receivedEmpty")}
              </p>
            </div>
          ) : (
            recommendations.map((rec) => {
              const playableId = `rec-play-${rec.id}`;
              const isPlaying = playingSongId === playableId && isAudioPlaying;
              const senderName =
                rec.sender.display_name || rec.sender.username;
              const queryTerm = encodeURIComponent(
                rec.artist ? `${rec.title} ${rec.artist}` : rec.title
              );
              const appleMusicUrl =
                rec.external_url ||
                `https://music.apple.com/${appleMusicCountry}/search?term=${queryTerm}`;
              const youtubeUrl = `https://www.youtube.com/results?search_query=${queryTerm}`;
              const spotifyUrl = `https://open.spotify.com/search/${queryTerm}`;

              return (
                <div
                  key={rec.id}
                  onClick={() => {
                    if (!rec.is_read) onMarkRead(rec.id);
                  }}
                  className={`rounded-2xl p-3.5 transition ${
                    !rec.is_read
                      ? "bg-rose-500/15 ring-1 ring-rose-400/45"
                      : "bg-white/[0.07] ring-1 ring-white/10"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <ProfileAvatar
                        profile={rec.sender}
                        className="h-6 w-6 text-[10px]"
                      />
                      <span className="font-bold text-white">{senderName}</span>
                      <span className="text-[11px] text-white/45">
                        {formatLocalizedRelativeTime(rec.created_at, locale)}
                      </span>
                      {!rec.is_read && (
                        <span className="h-2 w-2 rounded-full bg-rose-400" />
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(rec.id);
                      }}
                      aria-label={t("common.delete")}
                      className="rounded-full p-1 text-white/40 hover:bg-white/10 hover:text-white cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-2.5 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!rec.is_read) onMarkRead(rec.id);
                        onPlay(rec);
                      }}
                      aria-label={
                        isPlaying ? t("common.pause") : t("common.preview")
                      }
                      className="group relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-white/10 ring-1 ring-white/15 cursor-pointer"
                    >
                      {rec.artwork_url ? (
                        <img
                          src={rec.artwork_url}
                          alt={rec.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-rose-500/35 to-purple-500/35">
                          <Disc3 className="h-5 w-5 text-white/75" />
                        </div>
                      )}
                      <span
                        data-keep-light-text
                        className={`absolute inset-0 flex items-center justify-center bg-black/40 transition ${
                          isPlaying
                            ? "opacity-100"
                            : "opacity-0 group-hover:opacity-100"
                        }`}
                      >
                        {isPlaying ? (
                          <Pause className="h-4 w-4 fill-white text-white" />
                        ) : (
                          <Play className="h-4 w-4 translate-x-0.5 fill-white text-white" />
                        )}
                      </span>
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold text-white">
                        {rec.title}
                      </div>
                      <div className="truncate text-xs text-white/60">
                        {rec.artist || "—"}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!rec.is_read) onMarkRead(rec.id);
                        onAddToLog(rec);
                      }}
                      className="liquid-cta inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      {t("friends.logButton")}
                    </button>
                  </div>

                  {rec.message && (
                    <p className="mt-2 text-xs text-white/80">「{rec.message}」</p>
                  )}

                  {/* Streaming Links */}
                  <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                    <a
                      href={appleMusicUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!rec.is_read) onMarkRead(rec.id);
                      }}
                      className="flex items-center justify-center gap-1 rounded-xl border border-rose-500/25 bg-rose-500/10 px-2 py-1.5 text-[11px] font-semibold text-rose-200 transition hover:bg-rose-500/20"
                    >
                      Apple Music
                      <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                    </a>
                    <a
                      href={youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!rec.is_read) onMarkRead(rec.id);
                      }}
                      className="flex items-center justify-center gap-1 rounded-xl border border-red-500/25 bg-red-500/10 px-2 py-1.5 text-[11px] font-semibold text-red-200 transition hover:bg-red-500/20"
                    >
                      YouTube
                      <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                    </a>
                    <a
                      href={spotifyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!rec.is_read) onMarkRead(rec.id);
                      }}
                      className="flex items-center justify-center gap-1 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-2 py-1.5 text-[11px] font-semibold text-emerald-200 transition hover:bg-emerald-500/20"
                    >
                      Spotify
                      <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
