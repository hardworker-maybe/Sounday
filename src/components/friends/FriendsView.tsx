"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
  HeartHandshake,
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
  computeFriendTasteMatches,
  DEMO_SEARCHABLE_USERS,
} from "@/data/demoFriends";
import { ProfileAvatar } from "@/components/songs/AccountMenuModal";
import { LiquidCalendarModal } from "@/components/songs/LiquidCalendarModal";
import { RecommendSongModal } from "./RecommendSongModal";
import {
  ReceivedRecommendationsModal,
  recToPlayableSong,
} from "./ReceivedRecommendationsModal";
import { FriendProfileModal } from "./FriendProfileModal";

type FriendsSubTab = "feed" | "manage";

interface FriendsViewProps {
  mode: "local" | "supabase";
  isSupabaseReady: boolean;
  currentProfile: Profile;
  mySongs: SongLog[];
  todayIso: string;
  playingSongId: string | null;
  isAudioPlaying: boolean;
  onPlayExternalSong: (song: SongLog, queue?: SongLog[]) => void;
  onQuickAddSong: (input: SongLogInput) => Promise<void> | void;
  onShowToast: (msg: string) => void;
  onBadgeCountChange?: (count: number) => void;
}

function formatJapaneseDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(y, m - 1, d);
  const weekdays = ["日", "月", "火", "水", "木", "金", "土"];
  return `${m}/${d}(${weekdays[date.getDay()]})`;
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
  onPlayExternalSong,
  onQuickAddSong,
  onShowToast,
  onBadgeCountChange,
}: FriendsViewProps) {
  const [subTab, setSubTab] = useState<FriendsSubTab>("feed");
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [profileModalFriendshipId, setProfileModalFriendshipId] = useState<
    string | null
  >(null);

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
  const hasSentRecommendationToday = useMemo(
    () =>
      data.sentRecommendations.some(
        (r) => toLocalDateIso(r.created_at) === todayIso
      ),
    [data.sentRecommendations, todayIso]
  );
  const incomingCount = data.incomingRequests.length;
  const totalBadge = unreadRecCount + incomingCount;

  useEffect(() => {
    onBadgeCountChange?.(totalBadge);
  }, [totalBadge, onBadgeCountChange]);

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
    return computeFriendTasteMatches(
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
      onShowToast("試聴音源が見つかりませんでした");
    } catch {
      onShowToast("試聴の読み込みに失敗しました");
    } finally {
      setResolvingPreviewId(null);
    }
  };

  const handleStartFriendsRadio = () => {
    const playable = filteredFeedSongs.filter((s) => Boolean(s.preview_url));
    const fallback = data.friendSongs.filter((s) => Boolean(s.preview_url));
    const queue = playable.length > 0 ? playable : fallback;
    if (queue.length === 0) {
      onShowToast("試聴できる曲がまだありません");
      return;
    }
    onPlayExternalSong(queue[0], queue);
    onShowToast(`ラジオ再生（${queue.length}曲）`);
  };

  const handleToggleReaction = async (
    songId: string,
    emoji: ReactionEmoji = "🎧"
  ) => {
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
        onShowToast(`エラー: ${res.error}`);
        loadOverview();
      }
    }
  };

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
      memo: `${sourceName}さんから`,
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
      onShowToast(`${target.display_name || target.username}さんに申請しました`);
      return;
    }

    const res = await sendFriendRequestAction(target.id);
    if (res.error) {
      onShowToast(res.error);
      return;
    }
    onShowToast(
      res.status === "accepted"
        ? "ふれんずになりました！"
        : "申請を送りました"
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
      onShowToast(accept ? "承認しました！" : "取り消しました");
      return;
    }

    const res = await respondFriendRequestAction(friendshipId, accept);
    if (res.error) {
      onShowToast(res.error);
      return;
    }
    onShowToast(accept ? "承認しました！" : "削除しました");
    await loadOverview();
  };

  const handleRemoveFriend = async (friendshipId: string, name: string) => {
    if (mode === "local") {
      setData((prev) => ({
        ...prev,
        friends: prev.friends.filter((f) => f.id !== friendshipId),
      }));
      onShowToast(`${name}さんを解除しました`);
      return;
    }

    const res = await removeFriendAction(friendshipId);
    if (res.error) {
      onShowToast(res.error);
      return;
    }
    onShowToast(`${name}さんを解除しました`);
    await loadOverview();
  };

  const handleSendRecommendation = async (input: FriendRecommendationInput) => {
    if (hasSentRecommendationToday) {
      throw new Error("おすすめを贈れるのは1日1曲までです");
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
      onShowToast("おすすめを贈りました");
      return;
    }

    const res = await sendRecommendationAction(input);
    if (res.error) throw new Error(res.error);
    onShowToast("おすすめを贈りました");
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
    onShowToast("削除しました");
  };

  const handleCopyInvite = async () => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/u/${currentProfile.username}`
        : `/u/${currentProfile.username}`;
    try {
      await navigator.clipboard.writeText(url);
      onShowToast(`コピーしました（@${currentProfile.username}）`);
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
              ふれんず
            </h2>
            {mode === "local" && isSupabaseReady && (
              <Link
                href="/login"
                className="rounded-full bg-white/12 px-2.5 py-0.5 text-[11px] font-semibold text-white/80 hover:bg-white/20"
              >
                デモ・ログイン
              </Link>
            )}
          </div>

          <button
            type="button"
            onClick={handleStartFriendsRadio}
            className="liquid-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-white transition active:scale-95 cursor-pointer"
            title="ふれんずの曲を連続試聴"
          >
            <Radio className="h-3.5 w-3.5 text-rose-300" />
            ラジオ
          </button>
        </div>

        {data.schemaNotReady && (
          <p className="rounded-xl bg-amber-500/15 px-3 py-2 text-[11px] text-amber-100 ring-1 ring-amber-400/35">
            Supabase で{" "}
            <code className="rounded bg-black/30 px-1">
              002_friends_schema.sql
            </code>{" "}
            を実行すると有効になります。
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
            <span>きろく</span>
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
            <span>一覧</span>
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
            再読み込み
          </button>
        </div>
      ) : (
        <>
          {/* ==============================================================
              SUB-TAB 1: FEED
             ============================================================== */}
          {subTab === "feed" && (
            <div className="space-y-4">
              {/* < Date Pill > Navigator */}
              <div className="flex w-full items-center justify-between gap-1.5 sm:w-auto sm:justify-start sm:gap-2">
                <button
                  type="button"
                  onClick={() =>
                    prevRecordedDate && setSelectedDate(prevRecordedDate)
                  }
                  disabled={!prevRecordedDate}
                  aria-label="前の記録日"
                  title={
                    prevRecordedDate
                      ? `${formatJapaneseDate(prevRecordedDate)}へ`
                      : "これより前の記録はありません"
                  }
                  className="liquid-pill flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white transition active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setIsCalendarOpen(true)}
                  aria-label="カレンダーから日付を選択"
                  className="liquid-pill group flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-white transition active:scale-[0.98] cursor-pointer sm:flex-none sm:gap-2 sm:px-4"
                >
                  <CalendarDays className="h-3.5 w-3.5 shrink-0 text-rose-300" />
                  {selectedDate === todayIso && (
                    <span className="hidden shrink-0 whitespace-nowrap rounded-full bg-rose-500/25 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-rose-200 uppercase ring-1 ring-rose-400/35 sm:inline-block">
                      TODAY
                    </span>
                  )}
                  <span className="whitespace-nowrap text-[clamp(12px,3.6vw,15px)] font-bold tracking-tight text-white tabular-nums">
                    {formatJapaneseDate(selectedDate)}
                  </span>
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-semibold text-white/90 tabular-nums">
                    {filteredFeedSongs.length}曲
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-white/55 transition group-hover:translate-y-0.5 group-hover:text-white" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    nextRecordedDate && setSelectedDate(nextRecordedDate)
                  }
                  disabled={!nextRecordedDate}
                  aria-label="次の記録日"
                  title={
                    nextRecordedDate
                      ? `${formatJapaneseDate(nextRecordedDate)}へ`
                      : "これより新しい記録はありません"
                  }
                  className="liquid-pill flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white transition active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {/* Feed Cards */}
              {filteredFeedSongs.length === 0 ? (
                <div className="liquid-glass flex flex-col items-center justify-center rounded-[26px] py-12 text-center">
                  <Disc3 className="h-9 w-9 text-white/35" />
                  <p className="mt-2.5 text-xs font-semibold text-white/75">
                    {data.friends.length === 0
                      ? "ふれんずを追加しよう"
                      : "この日の曲はありません"}
                  </p>
                  {data.friends.length === 0 && (
                    <button
                      type="button"
                      onClick={() => setSubTab("manage")}
                      className="liquid-cta mt-3 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold text-white cursor-pointer"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      追加する
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {filteredFeedSongs.map((song) => {
                    const isPlaying =
                      playingSongId === song.id && isAudioPlaying;
                    const isResolving = resolvingPreviewId === song.id;
                    const authorName =
                      song.author.display_name || song.author.username;
                    const listenedReaction = song.reactions.find(
                      (r) => r.emoji === "🎧"
                    );
                    const listenedCount = listenedReaction?.count ?? 0;
                    const listenedByMe =
                      listenedReaction?.reactedByMe ?? false;

                    return (
                      <article
                        key={song.id}
                        className="liquid-glass flex flex-col gap-3 rounded-[24px] p-3.5 transition hover:bg-white/[0.11]"
                      >
                        {/* Author + Date + Rating */}
                        <div className="flex items-center justify-between gap-2">
                          <Link
                            href={`/u/${song.author.username}`}
                            className="group flex min-w-0 items-center gap-2"
                          >
                            <ProfileAvatar
                              profile={song.author}
                              className="h-6 w-6 text-[10px]"
                            />
                            <span className="truncate text-xs font-bold text-white group-hover:text-rose-200">
                              {authorName}
                            </span>
                          </Link>

                          {song.rating && (
                            <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-200">
                              <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
                              {song.rating}
                            </span>
                          )}
                        </div>

                        {/* Track row */}
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              handlePlaySong(song, filteredFeedSongs)
                            }
                            aria-label={isPlaying ? "一時停止" : "試聴"}
                            className="group relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-white/10 ring-1 ring-white/15 cursor-pointer"
                          >
                            {song.artwork_url ? (
                              <img
                                src={song.artwork_url}
                                alt={song.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-rose-500/35 to-violet-600/35">
                                <Disc3 className="h-6 w-6 text-white/75" />
                              </div>
                            )}
                            <span
                              className={`absolute inset-0 flex items-center justify-center bg-black/40 transition ${
                                isPlaying || isResolving
                                  ? "opacity-100"
                                  : "opacity-0 group-hover:opacity-100"
                              }`}
                            >
                              {isResolving ? (
                                <Loader2 className="h-4 w-4 animate-spin text-white" />
                              ) : isPlaying ? (
                                <Pause className="h-4 w-4 fill-white text-white" />
                              ) : (
                                <Play className="h-4 w-4 translate-x-0.5 fill-white text-white" />
                              )}
                            </span>
                          </button>

                          <div className="min-w-0 flex-1">
                            <h3 className="truncate text-sm font-bold text-white">
                              {song.title}
                            </h3>
                            <p className="truncate text-xs text-white/60">
                              {song.artist || "—"}
                            </p>
                            {song.memo && (
                              <p className="mt-1 truncate text-[11px] text-white/70">
                                {song.memo}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Single Reaction + Quick Add */}
                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <button
                            type="button"
                            onClick={() => handleToggleReaction(song.id, "🎧")}
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition active:scale-95 cursor-pointer ${
                              listenedByMe
                                ? "bg-rose-500/30 text-rose-100 ring-1 ring-rose-400/50"
                                : "bg-white/[0.08] text-white/75 hover:bg-white/15"
                            }`}
                          >
                            <Headphones className="h-3.5 w-3.5" />
                            <span>聴いたよ</span>
                            {listenedCount > 0 && (
                              <span className="tabular-nums">
                                {listenedCount}
                              </span>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleAddToMyLog(song, authorName)}
                            className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-white/90 transition hover:bg-white/20 active:scale-95 cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                            記録
                          </button>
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
                    みんなの★4〜5
                  </div>
                  <div className="flex gap-2.5 overflow-x-auto pb-1">
                    {friendTopPicks.map((song) => {
                      const isPlaying =
                        playingSongId === song.id && isAudioPlaying;
                      return (
                        <div
                          key={`pick-${song.id}`}
                          className="liquid-glass w-32 shrink-0 rounded-2xl p-2"
                        >
                          <button
                            type="button"
                            onClick={() => handlePlaySong(song, friendTopPicks)}
                            className="group relative aspect-square w-full overflow-hidden rounded-xl bg-white/10 cursor-pointer"
                          >
                            {song.artwork_url ? (
                              <img
                                src={song.artwork_url}
                                alt={song.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-rose-500/35 to-indigo-500/35">
                                <Disc3 className="h-7 w-7 text-white/70" />
                              </div>
                            )}
                            <span
                              className={`absolute inset-0 flex items-center justify-center bg-black/35 transition ${
                                isPlaying
                                  ? "opacity-100"
                                  : "opacity-0 group-hover:opacity-100"
                              }`}
                            >
                              {isPlaying ? (
                                <Pause className="h-5 w-5 fill-white text-white" />
                              ) : (
                                <Play className="h-5 w-5 translate-x-0.5 fill-white text-white" />
                              )}
                            </span>
                          </button>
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
                      placeholder="@ID でふれんず検索"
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
                    title={`@${currentProfile.username} をコピー`}
                  >
                    <Copy className="h-3 w-3" />
                    IDコピー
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
                              申請中
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSendFriendRequest(user)}
                              className="liquid-cta rounded-full px-3 py-1 text-[11px] font-bold text-white cursor-pointer"
                            >
                              {rel === "incoming" ? "承認" : "申請"}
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
                    届いた申請 ({data.incomingRequests.length})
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
                          承認
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRespondRequest(req.id, false)}
                          className="rounded-full bg-white/10 p-1 text-white/70 hover:bg-white/20 cursor-pointer"
                          aria-label="辞退"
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
                    申請中 ({data.outgoingRequests.length})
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
                        取消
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
                    const unreadFromFriend = recsFromFriend.filter(
                      (r) => !r.is_read
                    ).length;

                    return (
                      <div
                        key={item.id}
                        className="liquid-glass flex items-center justify-between gap-2 rounded-[22px] p-3.5"
                      >
                        {/* Tap avatar/name to open FriendProfileModal */}
                        <button
                          type="button"
                          onClick={() => setProfileModalFriendshipId(item.id)}
                          title={`${name}さんのプロフィールを見る`}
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
                                  <HeartHandshake className="h-3 w-3" />
                                  {match.score}%
                                </span>
                              )}
                            </div>
                            <div className="truncate text-[10px] text-white/50">
                              @{f.username}
                            </div>
                          </div>
                        </button>

                        {/* Option A: 🎁 = received from this friend, ✈️ = send 1 song/day */}
                        <div className="flex shrink-0 items-center gap-1.5">
                          {recsFromFriend.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setReceivedModalFriendId(f.id);
                                setIsReceivedModalOpen(true);
                              }}
                              title={`${name}さんから届いた曲を見る`}
                              aria-label={`${name}さんから届いた曲を見る`}
                              className={`relative rounded-full p-2 transition cursor-pointer ${
                                unreadFromFriend > 0
                                  ? "bg-rose-500/25 text-rose-200 ring-1 ring-rose-400/50 hover:bg-rose-500/35"
                                  : "bg-white/12 text-rose-200 hover:bg-white/22"
                              }`}
                            >
                              <Gift className="h-3.5 w-3.5" />
                              <span
                                className={`absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold text-white tabular-nums ${
                                  unreadFromFriend > 0
                                    ? "bg-rose-500"
                                    : "bg-white/30"
                                }`}
                              >
                                {recsFromFriend.length}
                              </span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              if (hasSentRecommendationToday) {
                                onShowToast(
                                  "おすすめを贈れるのは1日1曲までです"
                                );
                                return;
                              }
                              setRecTargetFriendId(f.id);
                              setIsRecModalOpen(true);
                            }}
                            title={
                              hasSentRecommendationToday
                                ? "本日は送信済み（1日1曲まで）"
                                : "おすすめを贈る（1日1曲まで）"
                            }
                            aria-label="おすすめを贈る"
                            className={`rounded-full p-2 transition cursor-pointer ${
                              hasSentRecommendationToday
                                ? "bg-white/6 text-white/30"
                                : "bg-white/12 text-white/85 hover:bg-white/22"
                            }`}
                          >
                            <Send className="h-3.5 w-3.5" />
                          </button>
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
        titleLabel={
          receivedModalFriendId
            ? `${
                data.friends.find((f) => f.friend.id === receivedModalFriendId)
                  ?.friend.display_name ||
                data.friends.find((f) => f.friend.id === receivedModalFriendId)
                  ?.friend.username ||
                "ふれんず"
              }さんから送られた曲`
            : "送られた曲"
        }
        recommendations={
          receivedModalFriendId
            ? data.receivedRecommendations.filter(
                (r) => r.sender_id === receivedModalFriendId
              )
            : data.receivedRecommendations
        }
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
            friendshipId={activeFriendship?.id ?? null}
            friend={activeFriend}
            latestSong={activeLatestSong}
            tasteMatch={
              activeFriend ? tasteMatches.get(activeFriend.id) ?? null : null
            }
            hasSentRecommendationToday={hasSentRecommendationToday}
            playingSongId={playingSongId}
            isAudioPlaying={isAudioPlaying}
            onClose={() => setProfileModalFriendshipId(null)}
            onPlaySong={(song) => handlePlaySong(song)}
            onAddToLog={(song) =>
              handleAddToMyLog(
                song,
                activeFriend?.display_name || activeFriend?.username || "ふれんず"
              )
            }
            onOpenRecommend={(friendId) => {
              if (hasSentRecommendationToday) {
                onShowToast("おすすめを贈れるのは1日1曲までです");
                return;
              }
              setRecTargetFriendId(friendId);
              setIsRecModalOpen(true);
            }}
            onRemoveFriend={handleRemoveFriend}
          />
        );
      })()}

      <RecommendSongModal
        isOpen={isRecModalOpen}
        friends={data.friends.map((f) => f.friend)}
        mySongs={mySongs}
        initialRecipientId={recTargetFriendId}
        onClose={() => setIsRecModalOpen(false)}
        onSubmit={handleSendRecommendation}
      />
    </div>
  );
}
