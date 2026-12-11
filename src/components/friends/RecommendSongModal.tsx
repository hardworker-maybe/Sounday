"use client";

import { useEffect, useState } from "react";
import {
  Check,
  Disc3,
  Gift,
  Library,
  Loader2,
  Search,
  Send,
  X,
} from "lucide-react";
import { useI18n } from "@/components/i18n/I18nProvider";
import type { ITunesTrack, Profile, SongLog } from "@/types/song";
import type { FriendRecommendationInput } from "@/types/friends";
import { getProfileInitial } from "@/components/songs/AccountMenuModal";

interface RecommendSongModalProps {
  isOpen: boolean;
  friends: Profile[];
  mySongs: SongLog[];
  initialRecipientId?: string | null;
  sentTodayRecipientIds?: Set<string>;
  onClose: () => void;
  onSubmit: (input: FriendRecommendationInput) => Promise<void>;
}

interface SelectedTrack {
  title: string;
  artist: string | null;
  artwork_url: string | null;
  preview_url: string | null;
  external_url: string | null;
}

export function RecommendSongModal({
  isOpen,
  friends,
  mySongs,
  initialRecipientId,
  sentTodayRecipientIds,
  onClose,
  onSubmit,
}: RecommendSongModalProps) {
  const { t } = useI18n();
  const [recipientId, setRecipientId] = useState<string>("");
  const [sourceTab, setSourceTab] = useState<"mine" | "search">("mine");
  const [myFilter, setMyFilter] = useState("");
  const [itunesQuery, setItunesQuery] = useState("");
  const [itunesResults, setItunesResults] = useState<ITunesTrack[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const [selectedTrack, setSelectedTrack] = useState<SelectedTrack | null>(null);
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    queueMicrotask(() => {
      const preferred =
        initialRecipientId && !sentTodayRecipientIds?.has(initialRecipientId)
          ? initialRecipientId
          : friends.find((f) => !sentTodayRecipientIds?.has(f.id))?.id || "";
      setRecipientId(preferred);
      setSelectedTrack(null);
      setMessage("");
      setMyFilter("");
      setItunesQuery("");
      setItunesResults([]);
      setError(null);
      setSourceTab(mySongs.length > 0 ? "mine" : "search");
    });
  }, [isOpen, initialRecipientId, sentTodayRecipientIds, friends, mySongs.length]);

  useEffect(() => {
    if (!isOpen || sourceTab !== "search") return;
    const q = itunesQuery.trim();
    if (q.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(
          `/api/itunes?q=${encodeURIComponent(q)}&limit=8`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const json = await res.json();
          setItunesResults(json.results ?? json.tracks ?? []);
        }
      } catch {
        // ignore abort
      } finally {
        setIsSearching(false);
      }
    }, 320);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [isOpen, sourceTab, itunesQuery]);

  if (!isOpen) return null;

  const filteredMySongs = mySongs
    .filter((s) => {
      const q = myFilter.trim().toLowerCase();
      if (!q) return true;
      return `${s.title} ${s.artist ?? ""}`.toLowerCase().includes(q);
    })
    .slice(0, 18);

  const handleSend = async () => {
    if (!recipientId) {
      setError(t("friends.recErrorNoFriend"));
      return;
    }
    if (sentTodayRecipientIds?.has(recipientId)) {
      setError(t("friends.toastDailyLimit"));
      return;
    }
    if (!selectedTrack) {
      setError(t("friends.recErrorNoSong"));
      return;
    }
    setIsSending(true);
    setError(null);
    try {
      await onSubmit({
        recipient_id: recipientId,
        title: selectedTrack.title,
        artist: selectedTrack.artist,
        artwork_url: selectedTrack.artwork_url,
        preview_url: selectedTrack.preview_url,
        external_url: selectedTrack.external_url,
        message: message.trim() || null,
      });
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("friends.recErrorSendFailed"));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="liquid-glass-strong flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-[32px] sm:rounded-[32px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="liquid-cta flex h-8 w-8 items-center justify-center rounded-full text-white">
              <Gift className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-white">
                {t("friends.recModalTitle")}
              </h2>
              <p className="text-[11px] text-white/60">
                {t("friends.recModalSubtitle")}
              </p>
            </div>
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
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* 1. Recipient picker */}
          <div>
            <label className="mb-2 block text-[11px] font-bold tracking-wider text-white/65 uppercase">
              {t("friends.recRecipientLabel")}
            </label>
            {friends.length === 0 ? (
              <p className="rounded-2xl bg-white/6 px-3.5 py-3 text-xs text-white/65">
                {t("friends.recNoFriends")}
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {friends.map((f) => {
                  const alreadySent = sentTodayRecipientIds?.has(f.id) ?? false;
                  const active = recipientId === f.id && !alreadySent;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      disabled={alreadySent}
                      title={
                        alreadySent
                          ? t("friends.sentTodayLimitTitle")
                          : undefined
                      }
                      onClick={() => setRecipientId(f.id)}
                      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        alreadySent
                          ? "bg-white/6 text-white/35 cursor-not-allowed"
                          : active
                            ? "liquid-pill-active cursor-pointer"
                            : "bg-white/10 text-white/80 hover:bg-white/16 cursor-pointer"
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                          alreadySent
                            ? "bg-white/10 text-white/40"
                            : active
                              ? "bg-black/15 text-zinc-900"
                              : "bg-rose-500/30 text-rose-100"
                        }`}
                      >
                        {getProfileInitial(f)}
                      </span>
                      <span>{f.display_name || f.username}</span>
                      {alreadySent && (
                        <span className="text-[10px] text-white/45">
                          ({t("friends.sentTodayShort")})
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2. Song picker */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-[11px] font-bold tracking-wider text-white/65 uppercase">
                {t("friends.recTrackLabel")}
              </label>
              <div className="inline-flex rounded-full bg-white/10 p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setSourceTab("mine")}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition cursor-pointer ${
                    sourceTab === "mine"
                      ? "bg-white text-zinc-900"
                      : "text-white/75 hover:text-white"
                  }`}
                >
                  <Library className="h-3 w-3" />
                  {t("friends.recTabMyLogs")}
                </button>
                <button
                  type="button"
                  onClick={() => setSourceTab("search")}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition cursor-pointer ${
                    sourceTab === "search"
                      ? "bg-white text-zinc-900"
                      : "text-white/75 hover:text-white"
                  }`}
                >
                  <Search className="h-3 w-3" />
                  {t("friends.recTabSearch")}
                </button>
              </div>
            </div>

            {selectedTrack && (
              <div className="mb-2.5 flex items-center gap-3 rounded-2xl bg-rose-500/20 p-2.5 ring-1 ring-rose-400/40">
                {selectedTrack.artwork_url ? (
                  <img
                    src={selectedTrack.artwork_url}
                    alt={selectedTrack.title}
                    className="h-11 w-11 shrink-0 rounded-xl object-cover"
                  />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/12">
                    <Disc3 className="h-5 w-5 text-rose-200" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold text-white">
                    {selectedTrack.title}
                  </div>
                  <div className="truncate text-[11px] text-rose-100/80">
                    {selectedTrack.artist || t("common.artistUnset")}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTrack(null)}
                  className="rounded-full bg-white/15 p-1.5 text-white/80 hover:bg-white/25 cursor-pointer"
                  aria-label={t("friends.recClearSelectionAria")}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {sourceTab === "mine" ? (
              <div className="space-y-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-white/45" />
                  <input
                    type="text"
                    value={myFilter}
                    onChange={(e) => setMyFilter(e.target.value)}
                    placeholder={t("friends.recFilterPlaceholder")}
                    className="w-full rounded-2xl bg-white/10 py-2 pr-3 pl-8 text-xs text-white placeholder-white/45 outline-none ring-1 ring-white/15 focus:ring-rose-400/60"
                  />
                </div>
                <div className="max-h-44 space-y-1 overflow-y-auto pr-1">
                  {filteredMySongs.length === 0 ? (
                    <p className="py-5 text-center text-xs text-white/55">
                      {t("friends.recNoMatch")}
                    </p>
                  ) : (
                    filteredMySongs.map((song) => {
                      const isPicked =
                        selectedTrack?.title === song.title &&
                        selectedTrack?.artist === song.artist;
                      return (
                        <button
                          key={song.id}
                          type="button"
                          onClick={() =>
                            setSelectedTrack({
                              title: song.title,
                              artist: song.artist,
                              artwork_url: song.artwork_url,
                              preview_url: song.preview_url,
                              external_url: song.external_url,
                            })
                          }
                          className={`flex w-full items-center gap-2.5 rounded-2xl px-2.5 py-2 text-left transition cursor-pointer ${
                            isPicked
                              ? "bg-rose-500/25 ring-1 ring-rose-400/50"
                              : "bg-white/[0.06] hover:bg-white/[0.12]"
                          }`}
                        >
                          {song.artwork_url ? (
                            <img
                              src={song.artwork_url}
                              alt={song.title}
                              className="h-9 w-9 shrink-0 rounded-lg object-cover"
                            />
                          ) : (
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10">
                              <Disc3 className="h-4 w-4 text-white/50" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-semibold text-white">
                              {song.title}
                            </div>
                            <div className="truncate text-[11px] text-white/60">
                              {song.artist || t("common.artistUnset")}
                            </div>
                          </div>
                          {isPicked && (
                            <Check className="h-4 w-4 shrink-0 text-rose-300" />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-white/45" />
                  <input
                    type="text"
                    value={itunesQuery}
                    onChange={(e) => {
                      const val = e.target.value;
                      setItunesQuery(val);
                      if (val.trim().length < 2) {
                        setItunesResults([]);
                      }
                    }}
                    placeholder={t("friends.recSearchPlaceholder")}
                    className="w-full rounded-2xl bg-white/10 py-2 pr-8 pl-8 text-xs text-white placeholder-white/45 outline-none ring-1 ring-white/15 focus:ring-rose-400/60"
                  />
                  {isSearching && (
                    <Loader2 className="absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-rose-300" />
                  )}
                </div>
                <div className="max-h-44 space-y-1 overflow-y-auto pr-1">
                  {itunesResults.length === 0 ? (
                    <p className="py-5 text-center text-xs text-white/55">
                      {itunesQuery.trim().length < 2
                        ? t("friends.recSearchPrompt")
                        : isSearching
                          ? t("common.searching")
                          : t("friends.recSearchEmpty")}
                    </p>
                  ) : (
                    itunesResults.map((track) => {
                      const isPicked =
                        selectedTrack?.title === track.title &&
                        selectedTrack?.artist === track.artist;
                      return (
                        <button
                          key={track.trackId}
                          type="button"
                          onClick={() =>
                            setSelectedTrack({
                              title: track.title,
                              artist: track.artist,
                              artwork_url: track.artworkUrl,
                              preview_url: track.previewUrl,
                              external_url: track.externalUrl,
                            })
                          }
                          className={`flex w-full items-center gap-2.5 rounded-2xl px-2.5 py-2 text-left transition cursor-pointer ${
                            isPicked
                              ? "bg-rose-500/25 ring-1 ring-rose-400/50"
                              : "bg-white/[0.06] hover:bg-white/[0.12]"
                          }`}
                        >
                          <img
                            src={track.artworkUrl}
                            alt={track.title}
                            className="h-9 w-9 shrink-0 rounded-lg object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-semibold text-white">
                              {track.title}
                            </div>
                            <div className="truncate text-[11px] text-white/60">
                              {track.artist}
                            </div>
                          </div>
                          {isPicked && (
                            <Check className="h-4 w-4 shrink-0 text-rose-300" />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 3. Message */}
          <div>
            <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-white/65 uppercase">
              {t("friends.recMessageLabel")}
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={2}
              maxLength={200}
              placeholder={t("friends.recMessagePlaceholder")}
              className="w-full resize-none rounded-2xl bg-white/10 px-3.5 py-2.5 text-xs text-white placeholder-white/45 outline-none ring-1 ring-white/15 focus:ring-rose-400/60"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-rose-500/20 px-3 py-2 text-xs font-medium text-rose-200 ring-1 ring-rose-400/40">
              {error}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-white/10 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-white/80 hover:bg-white/15 cursor-pointer"
          >
            {t("common.cancel")}
          </button>
          <button
            type="button"
            disabled={
              isSending ||
              !recipientId ||
              Boolean(sentTodayRecipientIds?.has(recipientId)) ||
              !selectedTrack
            }
            onClick={handleSend}
            className="liquid-cta inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold text-white disabled:opacity-45 cursor-pointer"
          >
            {isSending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            {t("friends.recSubmit")}
          </button>
        </div>
      </div>
    </div>
  );
}
