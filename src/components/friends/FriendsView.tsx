"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Disc3,
  Gift,
  Headphones,
  Loader2,
  Pause,
  Play,
  Plus,
  Radio,
  Search,
  Send,
  Sparkles,
  Star,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import type { Profile, SongLog, SongLogInput } from "@/types/song";
import {
  type FriendRecommendation,
  type FriendRecommendationInput,
  type FriendSongLog,
  type FriendsOverviewData,
  type ReactionEmoji,
} from "@/types/friends";
import {
  deleteRecommendationAction,
  getFriendsOverviewAction,
  markRecommendationReadAction,
  removeFriendAction,
  respondFriendRequestAction,
  searchUsersAction,
  sendFriendRequestAction,
  sendRecommendationAction,
  toggleSongReactionAction,
} from "@/lib/actions/friends";
import {
  buildDemoFriendsData,
  DEMO_SEARCHABLE_USERS,
} from "@/data/demoFriends";
import {
  computeFriendSyncMatches,
  findFeedSongSync,
  groupFeedSongsByTrack,
} from "@/lib/friendSync";
import { ProfileAvatar } from "@/components/songs/AccountMenuModal";
import { LiquidCalendarModal } from "@/components/songs/LiquidCalendarModal";
import { RecommendSongModal } from "./RecommendSongModal";
import {
  ReceivedRecommendationsModal,
  recToPlayableSong,
  type RecommendationModalTab,
} from "./ReceivedRecommendationsModal";
import { FriendProfileModal } from "./FriendProfileModal";
import { SyncShareCardModal } from "./SyncShareCardModal";
import { useI18n } from "@/components/i18n/I18nProvider";
import { formatDateWithWeekday, formatShortMonthDay } from "@/lib/i18n/format";

type FriendsSubTab = "feed" | "manage";

interface FriendsViewProps {
  mode: "local" | "supabase";
  isSupabaseReady: boolean;
  currentProfile: Profile;
  mySongs: SongLog[];
  todayIso: string;
  playingSongId: string | null;
  isAudioPlaying: boolean;
  isSongDetailOpen?: boolean;
  onPlayExternalSong: (song: SongLog, queue?: SongLog[]) => void;
  onSelectFriendSong?: (
    song: FriendSongLog,
    groupSongs?: FriendSongLog[]
  ) => void;
  onRegisterReactionHandler?: (
    handler: ((songId: string) => void) | null
  ) => void;
  onQuickAddSong: (input: SongLogInput) => Promise<void> | void;
  onShowToast: (msg: string) => void;
  onBadgeCountChange?: (count: number) => void;
  onQuizDataChange?: (payload: {
    friends: Profile[];
    friendSongs: FriendSongLog[];
  }) => void;
}

function formatJapaneseDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(y, m - 1, d);
  const weekdays = ["日", "月", "火", "水", "木", "金", "土"];
  return `${m}/${d}(${weekdays[date.getDay()]})`;
}

function formatShortSlashDate(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${Number(parts[1])}/${Number(parts[2])}`;
}

function toLocalDateIso(isoTimestamp: string): string {
  const dt = new Date(isoTimestamp);
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function FriendsView({
  mode,
  isSupabaseReady,
  currentProfile,
  mySongs,
  todayIso,
  playingSongId,
  isAudioPlaying,
  isSongDetailOpen = false,
  onPlayExternalSong,
  onSelectFriendSong,
  onRegisterReactionHandler,
  onQuickAddSong,
  onShowToast,
  onBadgeCountChange,
  onQuizDataChange,
}: FriendsViewProps) {
  const { locale, t } = useI18n();
  const formatDayLabel = useCallback(
    (isoDate: string) =>
      locale === "ja"
        ? formatJapaneseDate(isoDate)
        : formatShortMonthDay(isoDate, locale),
    [locale]
  );
  const formatDayTitle = useCallback(
    (isoDate: string) => formatDateWithWeekday(isoDate, locale),
    [locale]
  );
  const [subTab, setSubTab] = useState<FriendsSubTab>("feed");
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const prevTodayIsoRef = useRef<string>(todayIso);

  useEffect(() => {
    if (todayIso !== prevTodayIsoRef.current) {
      const previousToday = prevTodayIsoRef.current;
      prevTodayIsoRef.current = todayIso;
      queueMicrotask(() => {
        setSelectedDate((current) =>
          current === previousToday ? todayIso : current
        );
      });
    }
  }, [todayIso]);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [profileModalFriendshipId, setProfileModalFriendshipId] = useState<
    string | null
  >(null);
  const [syncCardFriendId, setSyncCardFriendId] = useState<string | null>(null);

  const [data, setData] = useState<FriendsOverviewData>(() =>
    mode === "local"
      ? buildDemoFriendsData(currentProfile)
      : {
          friends: [],
          incomingRequests: [],
          outgoingRequests: [],
          friendSongs: [],
          receivedRecommendations: [],
          sentRecommendations: [],
        }
  );
  const [isLoading, setIsLoading] = useState(mode === "supabase");
  const [loadError, setLoadError] = useState<string | null>(null);

  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Profile[]>([]);
  const [isSearchingUsers, setIsSearchingUsers] = useState(false);

  const [isRecModalOpen, setIsRecModalOpen] = useState(false);
  const [isReceivedModalOpen, setIsReceivedModalOpen] = useState(false);
  const [receivedModalTab, setReceivedModalTab] =
    useState<RecommendationModalTab>("received");
  const [receivedModalFriendId, setReceivedModalFriendId] = useState<
    string | null
  >(null);
  const [recTargetFriendId, setRecTargetFriendId] = useState<string | null>(
    null
  );
  const [resolvingPreviewId, setResolvingPreviewId] = useState<string | null>(
    null
  );

  const loadOverview = useCallback(async () => {
    if (mode !== "supabase") return;
    setIsLoading(true);
    setLoadError(null);
    const res = await getFriendsOverviewAction();
    if (res.error) {
      setLoadError(res.error);
    } else if (res.data) {
      setData(res.data);
    }
    setIsLoading(false);
  }, [mode]);

  useEffect(() => {
    if (mode !== "supabase") return;
    let cancelled = false;
    getFriendsOverviewAction().then((res) => {
      if (cancelled) return;
      if (res.error) {
        setLoadError(res.error);
      } else if (res.data) {
        setData(res.data);
      }
      setIsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [mode]);

  const unreadRecCount = useMemo(
    () => data.receivedRecommendations.filter((r) => !r.is_read).length,
    [data.receivedRecommendations]
  );
  const sentTodayRecipientIds = useMemo(
    () =>
      new Set(
        data.sentRecommendations
          .filter((r) => toLocalDateIso(r.created_at) === todayIso)
          .map((r) => r.recipient_id)
      ),
    [data.sentRecommendations, todayIso]
  );
  const incomingCount = data.incomingRequests.length;
  const totalBadge = unreadRecCount + incomingCount;

  useEffect(() => {
    onBadgeCountChange?.(totalBadge);
  }, [totalBadge, onBadgeCountChange]);

  useEffect(() => {
    onQuizDataChange?.({
      friends: data.friends.map((f) => f.friend),
      friendSongs: data.friendSongs,
    });
  }, [data.friends, data.friendSongs, onQuizDataChange]);

  // Lazily enrich demo songs' artwork/preview in local mode
  useEffect(() => {
    if (mode !== "local") return;
    let cancelled = false;
    const enrichDemo = async () => {
      const targets = data.friendSongs.filter((s) => !s.artwork_url);
      if (targets.length === 0) return;

      const updatedSongs = [...data.friendSongs];
      await Promise.all(
        targets.map(async (song) => {
          try {
            const q = `${song.title} ${song.artist ?? ""}`.trim();
            const res = await fetch(
              `/api/itunes?q=${encodeURIComponent(q)}&limit=1`
            );
            if (!res.ok) return;
            const json = await res.json();
            const track = (json.results ?? json.tracks)?.[0];
            if (track) {
              const idx = updatedSongs.findIndex((x) => x.id === song.id);
              if (idx >= 0) {
                updatedSongs[idx] = {
                  ...updatedSongs[idx],
                  artwork_url: track.artworkUrl || null,
                  preview_url: track.previewUrl || null,
                  external_url: track.externalUrl || null,
                };
              }
            }
          } catch {
            // ignore
          }
        })
      );

      const updatedRecs = [...data.receivedRecommendations];
      await Promise.all(
        updatedRecs
          .filter((r) => !r.artwork_url)
          .map(async (rec) => {
            try {
              const q = `${rec.title} ${rec.artist ?? ""}`.trim();
              const res = await fetch(
                `/api/itunes?q=${encodeURIComponent(q)}&limit=1`
              );
              if (!res.ok) return;
              const json = await res.json();
              const track = json.tracks?.[0];
              if (track) {
                const idx = updatedRecs.findIndex((x) => x.id === rec.id);
                if (idx >= 0) {
                  updatedRecs[idx] = {
                    ...updatedRecs[idx],
                    artwork_url: track.artworkUrl || null,
                    preview_url: track.previewUrl || null,
                    external_url: track.externalUrl || null,
                  };
                }
              }
            } catch {
              // ignore
            }
          })
      );

      if (!cancelled) {
        setData((prev) => ({
          ...prev,
          friendSongs: updatedSongs,
          receivedRecommendations: updatedRecs,
          friends: prev.friends.map((fr) => {
            const fav = fr.friend.favorite_song;
            if (!fav || fav.artwork_url) return fr;
            const matched = updatedSongs.find(
              (s) => s.title === fav.title && s.artist === fav.artist
            );
            if (!matched) return fr;
            return {
              ...fr,
              friend: {
                ...fr.friend,
                favorite_song: {
                  ...fav,
                  artwork_url: matched.artwork_url,
                  preview_url: matched.preview_url,
                  external_url: matched.external_url,
                },
              },
            };
          }),
        }));
      }
    };
    enrichDemo();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const tasteMatches = useMemo(() => {
    return computeFriendSyncMatches(
      mySongs,
      data.friendSongs,
      data.friends.map((f) => f.friend.id)
    );
  }, [mySongs, data.friendSongs, data.friends]);

  const friendSongCountByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of data.friendSongs) {
      map.set(s.listened_date, (map.get(s.listened_date) ?? 0) + 1);
    }
    return map;
  }, [data.friendSongs]);

  const recordedDatesDesc = useMemo(
    () => Array.from(friendSongCountByDate.keys()).sort((a, b) => b.localeCompare(a)),
    [friendSongCountByDate]
  );

  const prevRecordedDate = useMemo(
    () => recordedDatesDesc.find((d) => d < selectedDate) ?? null,
    [recordedDatesDesc, selectedDate]
  );

  const nextRecordedDate = useMemo(() => {
    const candidates = new Set<string>(recordedDatesDesc);
    candidates.add(todayIso);
    return (
      Array.from(candidates)
        .sort((a, b) => a.localeCompare(b))
        .find((d) => d > selectedDate) ?? null
    );
  }, [recordedDatesDesc, selectedDate, todayIso]);

  const filteredFeedSongs = useMemo(
    () => data.friendSongs.filter((song) => song.listened_date === selectedDate),
    [data.friendSongs, selectedDate]
  );

  const groupedFeedSongs = useMemo(
    () => groupFeedSongsByTrack(filteredFeedSongs),
    [filteredFeedSongs]
  );

  const friendTopPicks = useMemo(
    () => data.friendSongs.filter((s) => (s.rating ?? 0) >= 4).slice(0, 8),
    [data.friendSongs]
  );

  const handlePlaySong = async (song: SongLog, queue?: SongLog[]) => {
    if (song.preview_url) {
      onPlayExternalSong(song, queue);
      return;
    }

    setResolvingPreviewId(song.id);
    try {
      const q = `${song.title} ${song.artist ?? ""}`.trim();
      const res = await fetch(
        `/api/itunes?q=${encodeURIComponent(q)}&limit=1`
      );
      if (res.ok) {
        const json = await res.json();
        const track = (json.results ?? json.tracks)?.[0];
        if (track?.previewUrl) {
          const enriched: SongLog = {
            ...song,
            artwork_url: song.artwork_url || track.artworkUrl || null,
            preview_url: track.previewUrl,
            external_url: song.external_url || track.externalUrl || null,
          };
          onPlayExternalSong(enriched, queue);
          return;
        }
      }
      onShowToast(t("friends.toastNoPreview"));
    } catch {
      onShowToast(t("friends.toastPreviewFailed"));
    } finally {
      setResolvingPreviewId(null);
    }
  };

  const handleStartFriendsRadio = () => {
    const playable = filteredFeedSongs.filter((s) => Boolean(s.preview_url));
    const fallback = data.friendSongs.filter((s) => Boolean(s.preview_url));
    const queue = playable.length > 0 ? playable : fallback;
    if (queue.length === 0) {
      onShowToast(t("friends.toastNoPlayable"));
      return;
    }
    onPlayExternalSong(queue[0], queue);
    onShowToast(t("friends.toastRadioStarted", { count: queue.length }));
  };

  const handleToggleReaction = useCallback(
    async (songId: string, emoji: ReactionEmoji = "🎧") => {
      setData((prev) => ({
        ...prev,
        friendSongs: prev.friendSongs.map((s) => {
          if (s.id !== songId) return s;
          const hasEntry = s.reactions.some((r) => r.emoji === emoji);
          const nextReactions = hasEntry
            ? s.reactions.map((r) => {
                if (r.emoji !== emoji) return r;
                const nextReacted = !r.reactedByMe;
                return {
                  ...r,
                  reactedByMe: nextReacted,
                  count: Math.max(0, r.count + (nextReacted ? 1 : -1)),
                };
              })
            : [...s.reactions, { emoji, count: 1, reactedByMe: true }];
          return { ...s, reactions: nextReactions };
        }),
      }));

      if (mode === "supabase") {
        const res = await toggleSongReactionAction(songId, emoji);
        if (res.error) {
          onShowToast(t("friends.toastError", { error: res.error }));
          loadOverview();
        }
      }
    },
    [mode, onShowToast, t, loadOverview]
  );

  useEffect(() => {
    if (!onRegisterReactionHandler) return;
    onRegisterReactionHandler((songId: string) => {
      void handleToggleReaction(songId, "🎧");
    });
    return () => {
      onRegisterReactionHandler(null);
    };
  }, [onRegisterReactionHandler, handleToggleReaction]);

  const handleAddToMyLog = async (
    item: {
      title: string;
      artist: string | null;
      artwork_url: string | null;
      preview_url: string | null;
      external_url: string | null;
      tags?: string[];
    },
    sourceName: string
  ) => {
    await onQuickAddSong({
      listened_date: todayIso,
      title: item.title,
      artist: item.artist,
      artwork_url: item.artwork_url,
      preview_url: item.preview_url,
      external_url: item.external_url,
      rating: null,
      tags: item.tags?.slice(0, 3) ?? [],
      memo: t("friends.fromFriendMemo", { name: sourceName }),
      bpm: null,
      musical_key: null,
      is_public: true,
    });
  };

  useEffect(() => {
    const q = userSearchQuery.trim();
    if (q.length < 1) return;

    const timer = setTimeout(async () => {
      if (mode === "local") {
        const lower = q.replace(/^@/, "").toLowerCase();
        setSearchResults(
          DEMO_SEARCHABLE_USERS.filter(
            (u) =>
              u.username.toLowerCase().includes(lower) ||
              (u.display_name ?? "").toLowerCase().includes(lower)
          )
        );
        return;
      }

      setIsSearchingUsers(true);
      const res = await searchUsersAction(q);
      if (res.data) {
        setSearchResults(res.data);
      }
      setIsSearchingUsers(false);
    }, 300);

    return () => clearTimeout(timer);
  }, [userSearchQuery, mode]);

  const handleSendFriendRequest = async (target: Profile) => {
    if (mode === "local") {
      setData((prev) => ({
        ...prev,
        outgoingRequests: [
          {
            id: `demo-out-${Date.now()}`,
            requester_id: currentProfile.id,
            addressee_id: target.id,
            status: "pending",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            friend: target,
          },
          ...prev.outgoingRequests,
        ],
      }));
      onShowToast(
        t("friends.toastRequested", {
          name: target.display_name || target.username,
        })
      );
      return;
    }

    const res = await sendFriendRequestAction(target.id);
    if (res.error) {
      onShowToast(res.error);
      return;
    }
    onShowToast(
      res.status === "accepted"
        ? t("friends.toastNowFriends")
        : t("friends.toastRequestSent")
    );
    await loadOverview();
  };

  const handleRespondRequest = async (
    friendshipId: string,
    accept: boolean
  ) => {
    if (mode === "local") {
      setData((prev) => {
        const target = prev.incomingRequests.find((r) => r.id === friendshipId);
        return {
          ...prev,
          incomingRequests: prev.incomingRequests.filter(
            (r) => r.id !== friendshipId
          ),
          outgoingRequests: prev.outgoingRequests.filter(
            (r) => r.id !== friendshipId
          ),
          friends:
            accept && target
              ? [{ ...target, status: "accepted" }, ...prev.friends]
              : prev.friends,
        };
      });
      onShowToast(
        accept ? t("friends.toastApproved") : t("friends.toastCancelled")
      );
      return;
    }

    const res = await respondFriendRequestAction(friendshipId, accept);
    if (res.error) {
      onShowToast(res.error);
      return;
    }
    onShowToast(
      accept ? t("friends.toastApproved") : t("friends.toastRemoved")
    );
    await loadOverview();
  };

  const handleRemoveFriend = async (friendshipId: string, name: string) => {
    if (mode === "local") {
      setData((prev) => ({
        ...prev,
        friends: prev.friends.filter((f) => f.id !== friendshipId),
      }));
      onShowToast(t("friends.toastUnfriended", { name }));
      return;
    }

    const res = await removeFriendAction(friendshipId);
    if (res.error) {
      onShowToast(res.error);
      return;
    }
    onShowToast(t("friends.toastUnfriended", { name }));
    await loadOverview();
  };

  const handleSendRecommendation = async (input: FriendRecommendationInput) => {
    if (sentTodayRecipientIds.has(input.recipient_id)) {
      throw new Error(t("friends.toastDailyLimit"));
    }

    if (mode === "local") {
      const recipient = data.friends.find(
        (f) => f.friend.id === input.recipient_id
      )?.friend;
      if (!recipient) return;
      const created: FriendRecommendation = {
        id: `demo-sent-${Date.now()}`,
        sender_id: currentProfile.id,
        recipient_id: recipient.id,
        title: input.title,
        artist: input.artist ?? null,
        artwork_url: input.artwork_url ?? null,
        preview_url: input.preview_url ?? null,
        external_url: input.external_url ?? null,
        message: input.message ?? null,
        is_read: false,
        created_at: new Date().toISOString(),
        sender: currentProfile,
        recipient,
      };
      setData((prev) => ({
        ...prev,
        sentRecommendations: [created, ...prev.sentRecommendations],
      }));
      onShowToast(t("friends.toastRecSent"));
      return;
    }

    const res = await sendRecommendationAction(input);
    if (res.error) throw new Error(res.error);
    onShowToast(t("friends.toastRecSent"));
    await loadOverview();
  };

  const handleMarkRecRead = async (recId: string) => {
    setData((prev) => ({
      ...prev,
      receivedRecommendations: prev.receivedRecommendations.map((r) =>
        r.id === recId ? { ...r, is_read: true } : r
      ),
    }));
    if (mode === "supabase") {
      await markRecommendationReadAction(recId);
    }
  };

  const handleDeleteRec = async (recId: string) => {
    setData((prev) => ({
      ...prev,
      receivedRecommendations: prev.receivedRecommendations.filter(
        (r) => r.id !== recId
      ),
      sentRecommendations: prev.sentRecommendations.filter(
        (r) => r.id !== recId
      ),
    }));
    if (mode === "supabase") {
      await deleteRecommendationAction(recId);
    }
    onShowToast(t("friends.toastRemoved"));
  };

  const handleCopyInvite = async () => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/u/${currentProfile.username}`
        : `/u/${currentProfile.username}`;
    try {
      await navigator.clipboard.writeText(url);
      onShowToast(
        t("friends.toastCopiedId", { username: currentProfile.username })
      );
    } catch {
      onShowToast(`@${currentProfile.username}`);
    }
  };

  const existingRelationIds = useMemo(() => {
    const map = new Map<string, "friend" | "incoming" | "outgoing">();
    for (const f of data.friends) map.set(f.friend.id, "friend");
    for (const f of data.incomingRequests) map.set(f.friend.id, "incoming");
    for (const f of data.outgoingRequests) map.set(f.friend.id, "outgoing");
    return map;
  }, [data.friends, data.incomingRequests, data.outgoingRequests]);

  return (
    <div className="space-y-4">
      {/* Compact Header */}
      <section className="liquid-glass space-y-3 rounded-[26px] p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-extrabold tracking-tight text-white">
              {t("friends.title")}
            </h2>
            {mode === "local" && isSupabaseReady && (
              <Link
                href="/login"
                className="rounded-full bg-white/12 px-2.5 py-0.5 text-[11px] font-semibold text-white/80 hover:bg-white/20"
              >
                {t("friends.demoLogin")}
              </Link>
            )}
          </div>

          <button
            type="button"
            onClick={handleStartFriendsRadio}
            className="liquid-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-white transition active:scale-95 cursor-pointer"
            title={t("friends.radioTitle")}
          >
            <Radio className="h-3.5 w-3.5 text-rose-300" />
            {t("friends.radioButton")}
          </button>
        </div>

        {data.schemaNotReady && (
          <p className="rounded-xl bg-amber-500/15 px-3 py-2 text-[11px] text-amber-100 ring-1 ring-amber-400/35">
            {t("friends.schemaNoticePrefix")}{" "}
            <code className="rounded bg-black/30 px-1">
              002_friends_schema.sql
            </code>{" "}
            {t("friends.schemaNoticeSuffix")}
          </p>
        )}

        {/* Sub-tab Switcher */}
        <div className="grid grid-cols-2 gap-1 rounded-full bg-black/25 p-1 ring-1 ring-white/10">
          <button
            type="button"
            onClick={() => setSubTab("feed")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-bold transition cursor-pointer ${
              subTab === "feed"
                ? "liquid-pill-active"
                : "text-white/70 hover:text-white"
            }`}
          >
            <Disc3 className="h-3.5 w-3.5" />
            <span>{t("friends.tabFeed")}</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab("manage")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-bold transition cursor-pointer ${
              subTab === "manage"
                ? "liquid-pill-active"
                : "text-white/70 hover:text-white"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>{t("friends.tabList")}</span>
            {totalBadge > 0 && (
              <span className="rounded-full bg-rose-500 px-1.5 py-0.2 text-[10px] font-bold text-white tabular-nums">
                {totalBadge}
              </span>
            )}
          </button>
        </div>
      </section>

      {isLoading ? (
        <div className="liquid-glass flex items-center justify-center rounded-[26px] py-14">
          <Loader2 className="h-6 w-6 animate-spin text-rose-300" />
        </div>
      ) : loadError ? (
        <div className="liquid-glass rounded-[26px] p-5 text-center">
          <p className="text-xs font-semibold text-rose-200">{loadError}</p>
          <button
            type="button"
            onClick={loadOverview}
            className="liquid-pill mt-3 rounded-full px-4 py-1.5 text-xs font-semibold text-white cursor-pointer"
          >
            {t("common.retry")}
          </button>
        </div>
      ) : (
        <>
          {/* ==============================================================
              SUB-TAB 1: FEED
             ============================================================== */}
          {subTab === "feed" && (
            <div className="space-y-3">
              {/* < Date Pill > Navigator */}
              <div className="flex w-full items-center justify-between gap-1.5 sm:w-auto sm:justify-start sm:gap-2">
                <button
                  type="button"
                  onClick={() =>
                    prevRecordedDate && setSelectedDate(prevRecordedDate)
                  }
                  disabled={!prevRecordedDate}
                  aria-label={t("songs.prevRecordedDateAria")}
                  title={
                    prevRecordedDate
                      ? t("songs.prevRecordedDateTitle", {
                          date: formatDayTitle(prevRecordedDate),
                        })
                      : t("songs.noEarlierRecords")
                  }
                  className="liquid-pill flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white transition active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setIsCalendarOpen(true)}
                  aria-label={t("songs.pickDateFromCalendarAria")}
                  className="liquid-pill group flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-white transition active:scale-[0.98] cursor-pointer sm:flex-none sm:gap-2 sm:px-4"
                >
                  <CalendarDays className="h-3.5 w-3.5 shrink-0 text-rose-300" />
                  {selectedDate === todayIso && (
                    <span className="hidden shrink-0 whitespace-nowrap rounded-full bg-rose-500/25 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-rose-200 uppercase ring-1 ring-rose-400/35 sm:inline-block">
                      TODAY
                    </span>
                  )}
                  <span className="whitespace-nowrap text-[clamp(12px,3.6vw,15px)] font-bold tracking-tight text-white tabular-nums">
                    {formatDayLabel(selectedDate)}
                  </span>
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-semibold text-white/90 tabular-nums">
                    {t("common.songsUnit", {
                      count: filteredFeedSongs.length,
                    })}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-white/55 transition group-hover:translate-y-0.5 group-hover:text-white" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    nextRecordedDate && setSelectedDate(nextRecordedDate)
                  }
                  disabled={!nextRecordedDate}
                  aria-label={t("songs.nextRecordedDateAria")}
                  title={
                    nextRecordedDate
                      ? t("songs.nextRecordedDateTitle", {
                          date: formatDayTitle(nextRecordedDate),
                        })
                      : t("songs.noNewerRecords")
                  }
                  className="liquid-pill flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white transition active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>

                {selectedDate !== todayIso && (
                  <button
                    type="button"
                    onClick={() => setSelectedDate(todayIso)}
                    className="liquid-pill shrink-0 whitespace-nowrap rounded-full px-2.5 py-2 text-xs font-semibold text-rose-200 transition active:scale-95 cursor-pointer sm:px-3"
                  >
                    {t("calendar.today")}
                  </button>
                )}
              </div>

              {/* Feed Cards */}
              {filteredFeedSongs.length === 0 ? (
                <div className="liquid-glass flex flex-col items-center justify-center rounded-[26px] py-12 text-center">
                  <Disc3 className="h-9 w-9 text-white/35" />
                  <p className="mt-2.5 text-xs font-semibold text-white/75">
                    {data.friends.length === 0
                      ? t("friends.emptyNoFriends")
                      : t("friends.emptyNoDaySongs")}
                  </p>
                  {data.friends.length === 0 && (
                    <button
                      type="button"
                      onClick={() => setSubTab("manage")}
                      className="liquid-cta mt-3 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold text-white cursor-pointer"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      {t("friends.addFriendButton")}
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                  {groupedFeedSongs.map((group) => {
                    const song = group.primary;
                    const isPlaying =
                      playingSongId === song.id && isAudioPlaying;
                    const isResolving = resolvingPreviewId === song.id;
                    const authorName =
                      song.author.display_name || song.author.username;
                    const syncInfo = findFeedSongSync(song, mySongs);
                    const isTrackSyncedWithMe =
                      syncInfo?.type === "same_day_song" ||
                      syncInfo?.type === "song";
                    const isSameDayTrackSync =
                      syncInfo?.type === "same_day_song";
                    const isSameDayArtistSync =
                      syncInfo?.type === "same_day_artist";
                    const displayProfiles = isTrackSyncedWithMe
                      ? [currentProfile, ...group.authors]
                      : group.authors;
                    const displayNames = displayProfiles
                      .map((p) => p.display_name || p.username)
                      .join(" & ");
                    const isMultiAuthor = displayProfiles.length > 1;
                    const listenedReaction = song.reactions.find(
                      (r) => r.emoji === "🎧"
                    );
                    const listenedCount = listenedReaction?.count ?? 0;
                    const listenedByMe =
                      listenedReaction?.reactedByMe ?? false;

                    return (
                      <article
                        key={song.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => onSelectFriendSong?.(song, group.songs)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onSelectFriendSong?.(song, group.songs);
                          }
                        }}
                        className={`liquid-glass flex flex-col gap-2 rounded-[20px] p-2.5 text-left transition hover:bg-white/[0.11] cursor-pointer focus:outline-none ${
                          isSameDayTrackSync
                            ? "ring-1 ring-rose-400/45"
                            : isTrackSyncedWithMe
                              ? "ring-1 ring-white/20"
                              : ""
                        }`}
                      >
                        {/* Track row */}
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePlaySong(song, filteredFeedSongs);
                            }}
                            aria-label={
                              isPlaying ? t("common.pause") : t("common.preview")
                            }
                            className="group relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-white/10 ring-1 ring-white/15 cursor-pointer"
                          >
                            {song.artwork_url ? (
                              <img
                                src={song.artwork_url}
                                alt={song.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-rose-500/35 to-violet-600/35">
                                <Disc3 className="h-5 w-5 text-white/75" />
                              </div>
                            )}
                            <span
                              data-keep-light-text
                              className={`absolute inset-0 flex items-center justify-center bg-black/40 transition ${
                                isPlaying || isResolving
                                  ? "opacity-100"
                                  : "opacity-0 group-hover:opacity-100"
                              }`}
                            >
                              {isResolving ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin text-white" />
                              ) : isPlaying ? (
                                <Pause className="h-3.5 w-3.5 fill-white text-white" />
                              ) : (
                                <Play className="h-3.5 w-3.5 translate-x-0.5 fill-white text-white" />
                              )}
                            </span>
                          </button>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1.5">
                              <h3 className="truncate text-[13px] leading-snug font-bold text-white">
                                {song.title}
                              </h3>
                              {song.rating && (
                                <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-bold text-amber-200 tabular-nums">
                                  <Star className="h-2.5 w-2.5 fill-amber-300 text-amber-300" />
                                  {song.rating}
                                </span>
                              )}
                            </div>
                            <p className="flex items-center gap-1 truncate text-[11px] leading-snug text-white/60">
                              <span className="truncate">
                                {song.artist || "—"}
                              </span>
                              {isSameDayArtistSync && (
                                <span
                                  title={t("friends.syncSameDayArtistTitle")}
                                  className="inline-flex shrink-0 text-rose-300"
                                >
                                  <Sparkles className="h-2.5 w-2.5" />
                                </span>
                              )}
                            </p>
                            {song.memo && (
                              <p className="mt-0.5 truncate text-[11px] leading-snug text-white/70">
                                {song.memo}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Compact Footer: Author + Sync + Actions */}
                        <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2">
                          <div className="flex min-w-0 items-center gap-1.5">
                            <Link
                              href={`/u/${song.author.username}`}
                              onClick={(e) => e.stopPropagation()}
                              className="group flex min-w-0 items-center gap-1.5"
                            >
                              <div
                                className={`flex shrink-0 items-center ${
                                  isMultiAuthor ? "-space-x-1.5" : ""
                                }`}
                              >
                                {displayProfiles.slice(0, 3).map((prof) => (
                                  <ProfileAvatar
                                    key={prof.id}
                                    profile={prof}
                                    className={`h-5 w-5 text-[9px] ${
                                      isMultiAuthor
                                        ? "ring-2 ring-black/40"
                                        : ""
                                    }`}
                                  />
                                ))}
                              </div>
                              <span className="truncate text-[11px] font-semibold text-white/80 group-hover:text-rose-200">
                                {displayNames}
                              </span>
                            </Link>

                            {isSameDayTrackSync ? (
                              <span
                                title={t("friends.syncSameDayTitle")}
                                className="inline-flex shrink-0 items-center text-rose-300"
                              >
                                <Sparkles className="h-3 w-3" />
                              </span>
                            ) : syncInfo?.type === "song" ? (
                              <span
                                title={t("friends.syncDiffDayTitle", {
                                  date: formatShortSlashDate(syncInfo.myDate),
                                })}
                                className="shrink-0 rounded-full bg-rose-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-rose-200/90 tabular-nums"
                              >
                                {formatShortSlashDate(syncInfo.myDate)}
                              </span>
                            ) : null}
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleReaction(song.id, "🎧");
                              }}
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition active:scale-95 cursor-pointer ${
                                listenedByMe
                                  ? "bg-rose-500/30 text-rose-100 ring-1 ring-rose-400/50"
                                  : "bg-white/[0.08] text-white/75 hover:bg-white/15"
                              }`}
                            >
                              <Headphones className="h-3 w-3" />
                              <span>{t("friends.reactionListened")}</span>
                              {listenedCount > 0 && (
                                <span className="tabular-nums">
                                  {listenedCount}
                                </span>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAddToMyLog(song, authorName);
                              }}
                              className="inline-flex items-center gap-0.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-white/90 transition hover:bg-white/20 active:scale-95 cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                              {t("friends.logButton")}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Compact Top Picks Shelf */}
              {friendTopPicks.length > 0 && (
                <section className="space-y-2 pt-1">
                  <div className="flex items-center gap-1.5 px-1 text-xs font-bold text-white/75">
                    <Sparkles className="h-3.5 w-3.5 text-rose-300" />
                    {t("friends.everyoneTopRated")}
                  </div>
                  <div className="flex gap-2.5 overflow-x-auto pb-1">
                    {friendTopPicks.map((song) => {
                      const isPlaying =
                        playingSongId === song.id && isAudioPlaying;
                      const isResolving = resolvingPreviewId === song.id;
                      return (
                        <div
                          key={`pick-${song.id}`}
                          role="button"
                          tabIndex={0}
                          onClick={() => onSelectFriendSong?.(song)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              onSelectFriendSong?.(song);
                            }
                          }}
                          className="liquid-glass group w-32 shrink-0 rounded-2xl p-2 text-left transition hover:bg-white/[0.11] active:scale-[0.98] cursor-pointer focus:outline-none"
                        >
                          <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-white/10">
                            {song.artwork_url ? (
                              <img
                                src={song.artwork_url}
                                alt={song.title}
                                className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-rose-500/35 to-indigo-500/35">
                                <Disc3 className="h-7 w-7 text-white/70" />
                              </div>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handlePlaySong(song, friendTopPicks);
                              }}
                              aria-label={
                                isPlaying
                                  ? t("common.pause")
                                  : t("common.preview")
                              }
                              className={`absolute right-1.5 bottom-1.5 flex h-8 w-8 items-center justify-center rounded-full transition duration-200 active:scale-90 cursor-pointer ${
                                isPlaying || isResolving
                                  ? "opacity-100 bg-rose-500 text-white shadow-lg shadow-rose-500/50 ring-1 ring-white/50"
                                  : "opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 focus:opacity-100 bg-black/55 text-white ring-1 ring-white/35 backdrop-blur-xl hover:bg-white hover:text-zinc-950"
                              }`}
                            >
                              {isResolving ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : isPlaying ? (
                                <Pause className="h-3.5 w-3.5 fill-current" />
                              ) : (
                                <Play className="h-3.5 w-3.5 translate-x-0.5 fill-current" />
                              )}
                            </button>
                          </div>
                          <div className="mt-1.5 truncate text-[11px] font-bold text-white">
                            {song.title}
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-white/55">
                            <span className="truncate">
                              {song.author.display_name || song.author.username}
                            </span>
                            <span className="shrink-0 font-bold text-amber-200">
                              ★{song.rating}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* ==============================================================
              SUB-TAB 2: MANAGE FRIENDS (+ per-friend recommendations)
             ============================================================== */}
          {subTab === "manage" && (
            <div className="space-y-4">
              {/* Compact Search & ID Copy */}
              <section className="liquid-glass space-y-2.5 rounded-[24px] p-3.5">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-white/45" />
                    <input
                      type="text"
                      value={userSearchQuery}
                      onChange={(e) => {
                        const val = e.target.value;
                        setUserSearchQuery(val);
                        if (val.trim().length < 1) {
                          setSearchResults([]);
                        }
                      }}
                      placeholder={t("friends.searchPlaceholder")}
                      className="w-full rounded-full bg-white/10 py-2 pr-8 pl-9 text-xs text-white placeholder-white/45 outline-none ring-1 ring-white/15 focus:ring-rose-400/60"
                    />
                    {isSearchingUsers && (
                      <Loader2 className="absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-rose-300" />
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/12 px-3 py-2 text-[11px] font-semibold text-white/90 hover:bg-white/20 cursor-pointer"
                    title={t("friends.copyIdTitle", {
                      username: currentProfile.username,
                    })}
                  >
                    <Copy className="h-3 w-3" />
                    {t("friends.copyIdButton")}
                  </button>
                </div>

                {searchResults.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {searchResults.map((user) => {
                      const rel = existingRelationIds.get(user.id);
                      return (
                        <div
                          key={user.id}
                          className="flex items-center justify-between gap-2 rounded-2xl bg-white/[0.07] px-3 py-2"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <ProfileAvatar
                              profile={user}
                              className="h-7 w-7 text-[11px]"
                            />
                            <div className="min-w-0">
                              <div className="truncate text-xs font-bold text-white">
                                {user.display_name || user.username}
                              </div>
                              <div className="truncate text-[10px] text-white/50">
                                @{user.username}
                              </div>
                            </div>
                          </div>

                          {rel === "friend" ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-200">
                              <UserCheck className="h-3.5 w-3.5" />
                            </span>
                          ) : rel === "outgoing" ? (
                            <span className="text-[11px] text-white/55">
                              {t("friends.pendingStatus")}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSendFriendRequest(user)}
                              className="liquid-cta rounded-full px-3 py-1 text-[11px] font-bold text-white cursor-pointer"
                            >
                              {rel === "incoming"
                                ? t("friends.acceptButton")
                                : t("friends.requestButton")}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Incoming Requests */}
              {data.incomingRequests.length > 0 && (
                <section className="liquid-glass space-y-2 rounded-[24px] p-3.5 ring-1 ring-rose-400/35">
                  <div className="text-[11px] font-bold text-rose-200">
                    {t("friends.incomingRequests", {
                      count: data.incomingRequests.length,
                    })}
                  </div>
                  {data.incomingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="flex items-center justify-between gap-2 rounded-2xl bg-white/[0.07] px-3 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <ProfileAvatar
                          profile={req.friend}
                          className="h-7 w-7 text-[11px]"
                        />
                        <span className="truncate text-xs font-bold text-white">
                          {req.friend.display_name || req.friend.username}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleRespondRequest(req.id, true)}
                          className="liquid-cta inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold text-white cursor-pointer"
                        >
                          <Check className="h-3 w-3" />
                          {t("friends.acceptButton")}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRespondRequest(req.id, false)}
                          className="rounded-full bg-white/10 p-1 text-white/70 hover:bg-white/20 cursor-pointer"
                          aria-label={t("friends.declineAria")}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </section>
              )}

              {/* Outgoing Requests */}
              {data.outgoingRequests.length > 0 && (
                <section className="liquid-glass space-y-2 rounded-[24px] p-3.5">
                  <div className="text-[11px] font-bold text-white/55">
                    {t("friends.outgoingRequests", {
                      count: data.outgoingRequests.length,
                    })}
                  </div>
                  {data.outgoingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="flex items-center justify-between gap-2 rounded-2xl bg-white/[0.06] px-3 py-2"
                    >
                      <span className="truncate text-xs font-bold text-white">
                        {req.friend.display_name || req.friend.username}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRespondRequest(req.id, false)}
                        className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-white/70 hover:bg-white/18 cursor-pointer"
                      >
                        {t("friends.cancelRequestButton")}
                      </button>
                    </div>
                  ))}
                </section>
              )}

              {/* Friends List */}
              {data.friends.length > 0 && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {data.friends.map((item) => {
                    const f = item.friend;
                    const match = tasteMatches.get(f.id);
                    const name = f.display_name || f.username;
                    const recsFromFriend = data.receivedRecommendations.filter(
                      (r) => r.sender_id === f.id
                    );
                    const sentToFriend = data.sentRecommendations.filter(
                      (r) => r.recipient_id === f.id
                    );
                    const unreadFromFriend = recsFromFriend.filter(
                      (r) => !r.is_read
                    ).length;
                    const hasRecHistory =
                      recsFromFriend.length > 0 || sentToFriend.length > 0;

                    return (
                      <div
                        key={item.id}
                        className="liquid-glass flex items-center justify-between gap-2 rounded-[22px] p-3.5"
                      >
                        {/* Tap avatar/name to open FriendProfileModal */}
                        <button
                          type="button"
                          onClick={() => setProfileModalFriendshipId(item.id)}
                          title={t("friends.viewProfileTitle", { name })}
                          className="group flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                        >
                          <ProfileAvatar
                            profile={f}
                            className="h-9 w-9 text-xs transition group-hover:scale-105"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-xs font-bold text-white group-hover:text-rose-200">
                                {name}
                              </span>
                              {match && match.score > 0 && (
                                <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-bold text-rose-200 tabular-nums">
                                  <Sparkles className="h-3 w-3" />
                                  {match.score}%
                                </span>
                              )}
                            </div>
                            <div className="truncate text-[10px] text-white/50">
                              @{f.username}
                            </div>
                          </div>
                        </button>

                        {/* Option A: 🎁 = received/sent history, ✈️ = send 1 song/day (or view today's sent) */}
                        <div className="flex shrink-0 items-center gap-1.5">
                          {hasRecHistory && (
                            <button
                              type="button"
                              onClick={() => {
                                setReceivedModalFriendId(f.id);
                                setReceivedModalTab(
                                  recsFromFriend.length === 0 &&
                                    sentToFriend.length > 0
                                    ? "sent"
                                    : "received"
                                );
                                setIsReceivedModalOpen(true);
                              }}
                              title={t("friends.viewHistoryTitle", { name })}
                              aria-label={t("friends.viewHistoryTitle", {
                                name,
                              })}
                              className={`relative rounded-full p-2 transition cursor-pointer ${
                                unreadFromFriend > 0
                                  ? "bg-rose-500/25 text-rose-200 ring-1 ring-rose-400/50 hover:bg-rose-500/35"
                                  : "bg-white/10 text-white/70 hover:bg-white/20 hover:text-white"
                              }`}
                            >
                              <Gift className="h-3.5 w-3.5" />
                              {unreadFromFriend > 0 && (
                                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white tabular-nums">
                                  {unreadFromFriend}
                                </span>
                              )}
                            </button>
                          )}

                          {(() => {
                            const sentTodayToFriend =
                              sentTodayRecipientIds.has(f.id);
                            return (
                              <button
                                type="button"
                                onClick={() => {
                                  if (sentTodayToFriend) {
                                    setReceivedModalFriendId(f.id);
                                    setReceivedModalTab("sent");
                                    setIsReceivedModalOpen(true);
                                    return;
                                  }
                                  setRecTargetFriendId(f.id);
                                  setIsRecModalOpen(true);
                                }}
                                title={
                                  sentTodayToFriend
                                    ? t("friends.sentTodayViewTitle")
                                    : t("friends.sendRecTitle")
                                }
                                aria-label={
                                  sentTodayToFriend
                                    ? t("friends.sentTodayViewTitle")
                                    : t("friends.sendRecAria")
                                }
                                className={`rounded-full p-2 transition cursor-pointer ${
                                  sentTodayToFriend
                                    ? "bg-white/6 text-white/40 hover:bg-white/12 hover:text-white/70"
                                    : "bg-white/12 text-white/85 hover:bg-white/22"
                                }`}
                              >
                                <Send className="h-3.5 w-3.5" />
                              </button>
                            );
                          })()}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </>
      )}

      <LiquidCalendarModal
        isOpen={isCalendarOpen}
        selectedDate={selectedDate}
        todayIso={todayIso}
        songCountByDate={friendSongCountByDate}
        onSelectDate={(iso) => setSelectedDate(iso)}
        onClose={() => setIsCalendarOpen(false)}
      />

      <ReceivedRecommendationsModal
        isOpen={isReceivedModalOpen}
        activeTab={receivedModalTab}
        onTabChange={setReceivedModalTab}
        titleLabel={
          receivedModalFriendId
            ? t("friends.historyWithTitle", {
                name:
                  data.friends.find((f) => f.friend.id === receivedModalFriendId)
                    ?.friend.display_name ||
                  data.friends.find((f) => f.friend.id === receivedModalFriendId)
                    ?.friend.username ||
                  t("common.friendFallback"),
              })
            : t("friends.historyDefaultTitle")
        }
        recommendations={
          receivedModalFriendId
            ? data.receivedRecommendations.filter(
                (r) => r.sender_id === receivedModalFriendId
              )
            : data.receivedRecommendations
        }
        sentRecommendations={
          receivedModalFriendId
            ? data.sentRecommendations.filter(
                (r) => r.recipient_id === receivedModalFriendId
              )
            : data.sentRecommendations
        }
        todayIso={todayIso}
        playingSongId={playingSongId}
        isAudioPlaying={isAudioPlaying}
        onClose={() => {
          setIsReceivedModalOpen(false);
          setReceivedModalFriendId(null);
        }}
        onPlay={(rec) => handlePlaySong(recToPlayableSong(rec))}
        onAddToLog={(rec) =>
          handleAddToMyLog(rec, rec.sender.display_name || rec.sender.username)
        }
        onMarkRead={handleMarkRecRead}
        onDelete={handleDeleteRec}
      />

      {(() => {
        const activeFriendship = data.friends.find(
          (f) => f.id === profileModalFriendshipId
        );
        const activeFriend = activeFriendship?.friend ?? null;
        const activeLatestSong = activeFriend
          ? data.friendSongs.find((s) => s.user_id === activeFriend.id) ?? null
          : null;
        return (
          <FriendProfileModal
            isOpen={Boolean(activeFriendship)}
            suspendEscape={isSongDetailOpen}
            friendshipId={activeFriendship?.id ?? null}
            friend={activeFriend}
            latestSong={activeLatestSong}
            tasteMatch={
              activeFriend ? tasteMatches.get(activeFriend.id) ?? null : null
            }
            hasSentRecommendationToday={
              activeFriend ? sentTodayRecipientIds.has(activeFriend.id) : false
            }
            playingSongId={playingSongId}
            isAudioPlaying={isAudioPlaying}
            onClose={() => setProfileModalFriendshipId(null)}
            onSelectSong={(song) => onSelectFriendSong?.(song)}
            onPlaySong={(song) => handlePlaySong(song)}
            onAddToLog={(song) =>
              handleAddToMyLog(
                song,
                activeFriend?.display_name ||
                  activeFriend?.username ||
                  t("common.friendFallback")
              )
            }
            onOpenRecommend={(friendId) => {
              if (sentTodayRecipientIds.has(friendId)) {
                setReceivedModalFriendId(friendId);
                setReceivedModalTab("sent");
                setIsReceivedModalOpen(true);
                return;
              }
              setRecTargetFriendId(friendId);
              setIsRecModalOpen(true);
            }}
            onOpenSyncCard={() => {
              if (activeFriend) setSyncCardFriendId(activeFriend.id);
            }}
            onRemoveFriend={handleRemoveFriend}
          />
        );
      })()}

      {(() => {
        const targetFriend = syncCardFriendId
          ? data.friends.find((f) => f.friend.id === syncCardFriendId)?.friend ??
            null
          : null;
        const targetMatch = syncCardFriendId
          ? tasteMatches.get(syncCardFriendId) ?? null
          : null;
        return (
          <SyncShareCardModal
            payload={
              targetFriend && targetMatch
                ? { me: currentProfile, friend: targetFriend, match: targetMatch }
                : null
            }
            onClose={() => setSyncCardFriendId(null)}
          />
        );
      })()}

      <RecommendSongModal
        isOpen={isRecModalOpen}
        friends={data.friends.map((f) => f.friend)}
        mySongs={mySongs}
        initialRecipientId={recTargetFriendId}
        sentTodayRecipientIds={sentTodayRecipientIds}
        onClose={() => setIsRecModalOpen(false)}
        onSubmit={handleSendRecommendation}
      />
    </div>
  );
}
