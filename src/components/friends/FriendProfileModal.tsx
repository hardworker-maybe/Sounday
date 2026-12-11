"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  Disc3,
  ExternalLink,
  Pause,
  Play,
  Plus,
  Send,
  Share2,
  Sparkles,
  UserMinus,
  X,
} from "lucide-react";
import { useI18n } from "@/components/i18n/I18nProvider";
import { getItunesCountryForLocale } from "@/lib/i18n/config";
import type { FavoriteSong, Profile, SongLog } from "@/types/song";
import type { FriendSongLog, FriendTasteMatch } from "@/types/friends";
import { ProfileAvatar } from "@/components/songs/AccountMenuModal";

interface FriendProfileModalProps {
  isOpen: boolean;
  friendshipId: string | null;
  friend: Profile | null;
  latestSong: FriendSongLog | null;
  tasteMatch: FriendTasteMatch | null;
  hasSentRecommendationToday: boolean;
  playingSongId: string | null;
  isAudioPlaying: boolean;
  onClose: () => void;
  onPlaySong: (song: SongLog) => void;
  onAddToLog: (song: {
    title: string;
    artist: string | null;
    artwork_url: string | null;
    preview_url: string | null;
    external_url: string | null;
  }) => void;
  onOpenRecommend: (friendId: string) => void;
  onOpenSyncCard: () => void;
  onRemoveFriend: (friendshipId: string, name: string) => void;
}

function formatShortSlashDate(iso: string): string {
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  return `${Number(parts[1])}/${Number(parts[2])}`;
}

function favoriteToPlayableSong(
  friend: Profile,
  fav: FavoriteSong
): SongLog {
  return {
    id: `fav-play-${friend.id}`,
    user_id: friend.id,
    listened_date: new Date().toISOString().slice(0, 10),
    title: fav.title,
    artist: fav.artist,
    artwork_url: fav.artwork_url,
    preview_url: fav.preview_url,
    external_url: fav.external_url,
    rating: null,
    tags: [],
    memo: null,
    bpm: null,
    musical_key: null,
    is_public: true,
    created_at: friend.created_at,
  };
}

export function FriendProfileModal({
  isOpen,
  friendshipId,
  friend,
  latestSong,
  tasteMatch,
  hasSentRecommendationToday,
  playingSongId,
  isAudioPlaying,
  onClose,
  onPlaySong,
  onAddToLog,
  onOpenRecommend,
  onOpenSyncCard,
  onRemoveFriend,
}: FriendProfileModalProps) {
  const { locale, t } = useI18n();
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const [showAllSync, setShowAllSync] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    queueMicrotask(() => {
      setConfirmingRemove(false);
      setShowAllSync(false);
    });
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !friend || !friendshipId) return null;

  const name = friend.display_name || friend.username;
  const featuredFavorite = friend.favorite_song ?? null;
  const featuredSong: SongLog | null = featuredFavorite
    ? favoriteToPlayableSong(friend, featuredFavorite)
    : latestSong;
  const isFeaturedCustom = Boolean(featuredFavorite);

  const isPlayingFeatured =
    Boolean(featuredSong) &&
    playingSongId === featuredSong?.id &&
    isAudioPlaying;

  const score = tasteMatch?.score ?? 0;
  const sharedArtists = tasteMatch?.sharedArtists ?? [];
  const sharedTags = tasteMatch?.sharedTags ?? [];
  const syncHistory = tasteMatch?.syncHistory ?? [];
  const visibleSyncHistory = showAllSync ? syncHistory : syncHistory.slice(0, 3);

  const queryTerm = featuredSong
    ? encodeURIComponent(
        featuredSong.artist
          ? `${featuredSong.title} ${featuredSong.artist}`
          : featuredSong.title
      )
    : "";
  const appleMusicCountry = getItunesCountryForLocale(locale).toLowerCase();
  const appleMusicUrl = featuredSong
    ? featuredSong.external_url ||
      `https://music.apple.com/${appleMusicCountry}/search?term=${queryTerm}`
    : "";
  const youtubeUrl = featuredSong
    ? `https://www.youtube.com/results?search_query=${queryTerm}`
    : "";
  const spotifyUrl = featuredSong
    ? `https://open.spotify.com/search/${queryTerm}`
    : "";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="liquid-glass-strong flex max-h-[88vh] w-full max-w-md flex-col overflow-hidden rounded-t-[32px] sm:rounded-[32px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <ProfileAvatar
              profile={friend}
              className="h-11 w-11 text-base shadow-inner"
            />
            <div className="min-w-0">
              <h2 className="truncate text-base font-extrabold text-white">
                {name}
              </h2>
              <p className="truncate text-xs text-white/55">@{friend.username}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/80 transition hover:bg-white/20 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Sync Rate */}
          <section className="rounded-2xl bg-white/[0.07] p-3.5 ring-1 ring-white/10">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-200">
                <Sparkles className="h-3.5 w-3.5" />
                {t("friends.syncLabel")}
              </span>
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold text-white tabular-nums">
                  {score > 0 ? `${score}%` : "—"}
                </span>
                {score > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSyncCard();
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-white/12 px-2.5 py-1 text-[10px] font-bold text-white/90 transition hover:bg-white/22 cursor-pointer"
                  >
                    <Share2 className="h-3 w-3" />
                    {t("friends.syncShareButton")}
                  </button>
                )}
              </div>
            </div>

            <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/30">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-400 via-fuchsia-400 to-indigo-400 transition-all duration-500"
                style={{ width: `${Math.max(score, 6)}%` }}
              />
            </div>

            {(sharedArtists.length > 0 || sharedTags.length > 0) && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {sharedArtists.map((a) => (
                  <span
                    key={`artist-${a}`}
                    className="rounded-full bg-white/12 px-2.5 py-0.5 text-[10px] font-semibold text-white/85"
                  >
                    🎵 {a}
                  </span>
                ))}
                {sharedTags.slice(0, 3).map((tag) => (
                  <span
                    key={`tag-${tag}`}
                    className="rounded-full bg-white/8 px-2.5 py-0.5 text-[10px] text-white/70"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* Sync History */}
          {syncHistory.length > 0 && (
            <section className="rounded-2xl bg-white/[0.07] p-3.5 ring-1 ring-white/10">
              <div className="mb-2.5 flex items-center justify-between text-xs font-bold text-white/80">
                <span>{t("friends.syncHistoryHeading")}</span>
                <span className="text-[11px] font-semibold text-white/45 tabular-nums">
                  {syncHistory.length}
                </span>
              </div>

              <div className="space-y-2">
                {visibleSyncHistory.map((entry) => {
                  const isPlayingEntry =
                    playingSongId === entry.friendSong.id && isAudioPlaying;
                  const isSameDay =
                    entry.type === "same_day_song" ||
                    entry.type === "same_day_artist";
                  return (
                    <div
                      key={entry.id}
                      className="flex items-center gap-2.5 rounded-xl bg-white/[0.05] p-2"
                    >
                      <button
                        type="button"
                        onClick={() => onPlaySong(entry.friendSong)}
                        aria-label={
                          isPlayingEntry ? t("common.pause") : t("common.preview")
                        }
                        className="group relative h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-white/10 ring-1 ring-white/10 cursor-pointer"
                      >
                        {entry.artwork_url ? (
                          <img
                            src={entry.artwork_url}
                            alt={entry.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-rose-500/35 to-indigo-500/35">
                            <Disc3 className="h-4 w-4 text-white/75" />
                          </div>
                        )}
                        <span
                          className={`absolute inset-0 flex items-center justify-center bg-black/40 transition ${
                            isPlayingEntry
                              ? "opacity-100"
                              : "opacity-0 group-hover:opacity-100"
                          }`}
                        >
                          {isPlayingEntry ? (
                            <Pause className="h-3.5 w-3.5 fill-white text-white" />
                          ) : (
                            <Play className="h-3.5 w-3.5 translate-x-0.5 fill-white text-white" />
                          )}
                        </span>
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-bold text-white">
                          {entry.title}
                        </div>
                        <div className="truncate text-[10px] text-white/55">
                          {entry.artist || "—"}
                        </div>
                      </div>

                      {isSameDay ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-200 tabular-nums ring-1 ring-rose-400/30">
                          <Sparkles className="h-2.5 w-2.5" />
                          {formatShortSlashDate(entry.friendDate)}
                        </span>
                      ) : (
                        <span className="shrink-0 text-[10px] font-semibold text-white/55 tabular-nums">
                          {formatShortSlashDate(entry.myDate)} ⇄{" "}
                          {formatShortSlashDate(entry.friendDate)}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {syncHistory.length > 3 && !showAllSync && (
                <button
                  type="button"
                  onClick={() => setShowAllSync(true)}
                  className="mt-2 flex w-full items-center justify-center gap-1 rounded-full py-1 text-[11px] font-semibold text-white/60 transition hover:bg-white/[0.06] hover:text-white cursor-pointer"
                >
                  <span>
                    {t("friends.syncShowMore", {
                      count: syncHistory.length - 3,
                    })}
                  </span>
                  <ChevronDown className="h-3 w-3" />
                </button>
              )}
            </section>
          )}

          {/* Favorite Song or Latest Listened Song */}
          <section className="rounded-2xl bg-white/[0.07] p-3.5 ring-1 ring-white/10">
            <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-white/80">
              <Sparkles className="h-3.5 w-3.5 text-rose-300" />
              {isFeaturedCustom
                ? t("friends.featuredFavorite")
                : t("friends.featuredRecent")}
            </div>

            {featuredSong ? (
              <>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onPlaySong(featuredSong)}
                    aria-label={
                      isPlayingFeatured ? t("common.pause") : t("common.preview")
                    }
                    className="group relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-white/10 ring-1 ring-white/15 cursor-pointer"
                  >
                    {featuredSong.artwork_url ? (
                      <img
                        src={featuredSong.artwork_url}
                        alt={featuredSong.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-rose-500/35 to-indigo-500/35">
                        <Disc3 className="h-6 w-6 text-white/75" />
                      </div>
                    )}
                    <span
                      className={`absolute inset-0 flex items-center justify-center bg-black/40 transition ${
                        isPlayingFeatured
                          ? "opacity-100"
                          : "opacity-0 group-hover:opacity-100"
                      }`}
                    >
                      {isPlayingFeatured ? (
                        <Pause className="h-4 w-4 fill-white text-white" />
                      ) : (
                        <Play className="h-4 w-4 translate-x-0.5 fill-white text-white" />
                      )}
                    </span>
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold text-white">
                      {featuredSong.title}
                    </div>
                    <div className="truncate text-xs text-white/60">
                      {featuredSong.artist || "—"}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onAddToLog(featuredSong)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/12 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-white/22 cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                    {t("friends.logButton")}
                  </button>
                </div>

                <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                  <a
                    href={appleMusicUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1 rounded-xl border border-rose-500/25 bg-rose-500/10 px-2 py-1.5 text-[11px] font-semibold text-rose-200 transition hover:bg-rose-500/20"
                  >
                    Apple Music
                    <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                  </a>
                  <a
                    href={youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1 rounded-xl border border-red-500/25 bg-red-500/10 px-2 py-1.5 text-[11px] font-semibold text-red-200 transition hover:bg-red-500/20"
                  >
                    YouTube
                    <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                  </a>
                  <a
                    href={spotifyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-2 py-1.5 text-[11px] font-semibold text-emerald-200 transition hover:bg-emerald-500/20"
                  >
                    Spotify
                    <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                  </a>
                </div>
              </>
            ) : (
              <p className="py-3 text-center text-xs text-white/50">
                {t("friends.noSongsYet")}
              </p>
            )}
          </section>

          {/* Primary Actions */}
          <div className="grid grid-cols-2 gap-2">
            <Link
              href={`/u/${friend.username}`}
              onClick={onClose}
              className="liquid-pill flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-bold text-white transition hover:bg-white/20"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {t("friends.viewLogsButton")}
            </Link>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenRecommend(friend.id);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-bold transition cursor-pointer ${
                hasSentRecommendationToday
                  ? "bg-white/8 text-white/40"
                  : "liquid-cta text-white"
              }`}
            >
              <Send className="h-3.5 w-3.5" />
              {hasSentRecommendationToday
                ? t("friends.sentTodayShort")
                : t("friends.giftSongButton")}
            </button>
          </div>
        </div>

        {/* Footer: Remove Friend with Confirmation */}
        <div className="border-t border-white/10 px-5 py-3">
          {confirmingRemove ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-rose-200">
                {t("friends.unfriendConfirm", { name })}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onRemoveFriend(friendshipId, name);
                    onClose();
                  }}
                  className="rounded-full bg-rose-500 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-400 cursor-pointer"
                >
                  {t("friends.unfriendConfirmYes")}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingRemove(false)}
                  className="rounded-full bg-white/12 px-3 py-1.5 text-xs font-semibold text-white/80 hover:bg-white/20 cursor-pointer"
                >
                  {t("friends.unfriendConfirmNo")}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingRemove(true)}
              className="flex w-full items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-semibold text-white/45 transition hover:bg-white/[0.06] hover:text-rose-200 cursor-pointer"
            >
              <UserMinus className="h-3.5 w-3.5" />
              {t("friends.unfriendButton")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
