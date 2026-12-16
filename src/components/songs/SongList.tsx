"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  Disc3,
  Hash,
  Home,
  LayoutGrid,
  Library,
  List,
  Loader2,
  LogIn,
  Palette,
  Plus,
  Search,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Star,
  Users,
  X,
} from "lucide-react";
import type {
  FavoriteSong,
  ITunesTrack,
  Profile,
  SongLog,
  SongLogInput,
  ViewMode,
} from "@/types/song";
import type { FriendSongLog } from "@/types/friends";
import { DEMO_PROFILE } from "@/data/seedSongs";
import { SoundayIcon } from "@/components/brand/SoundayIcon";
import {
  bulkCreateSongsAction,
  createSongAction,
  deleteSongAction,
  updateSongAction,
} from "@/lib/actions/songs";
import {
  getFriendsOverviewAction,
  toggleSongReactionAction,
  updateFavoriteSongAction,
} from "@/lib/actions/friends";
import { buildDemoFriendsData } from "@/data/demoFriends";
import { MusicQuizModal } from "@/components/quiz/MusicQuizModal";
import { ThemedQuizFab } from "@/components/quiz/ThemedQuizFab";
import {
  getPlayableUniqueSongs,
  loadDailyQuizHistory,
  makeDailyQuizKey,
  saveDailyQuizAnswer,
  type DailyQuizAnswer,
  type DailyQuizHistoryMap,
  type QuizMode,
} from "@/lib/musicQuiz";
import { createClient } from "@/lib/supabase/client";
import { exportSongsToExcel, parseExcelSongs } from "@/lib/excel";
import {
  buildTrackCountMap,
  findSameDayDuplicate,
  findTrackHistory,
  getLatestRatedFavorites,
  getSongTrackKey,
  groupSongsByTrack,
} from "@/lib/songTrack";
import { AccountMenuModal, ProfileAvatar } from "./AccountMenuModal";
import { SongCard } from "./SongCard";
import { SongDetailModal } from "./SongDetailModal";
import { SongFormModal } from "./SongFormModal";
import { FloatingMiniPlayer } from "./FloatingMiniPlayer";
import { useUnifiedAudioPlayer } from "./useUnifiedAudioPlayer";
import { LiquidCalendarModal } from "./LiquidCalendarModal";
import { InsightsView } from "./InsightsView";
import { FavoritesView } from "./FavoritesView";
import {
  PeriodFilterBar,
  filterSongsByPeriod,
  formatPeriodDateStamp,
  formatPeriodLabel,
  type PeriodFilter,
} from "./PeriodFilterBar";
import { FriendsView } from "@/components/friends/FriendsView";
import { FavoriteSongPickerModal } from "@/components/friends/FavoriteSongPickerModal";
import { ShareCardModal } from "@/components/share/ShareCardModal";
import { ShareHubModal } from "@/components/share/ShareHubModal";
import { ThemeStudioModal } from "@/components/theme/ThemeStudioModal";
import { useTheme } from "@/components/theme/ThemeProvider";
import { useI18n } from "@/components/i18n/I18nProvider";
import { formatDateWithWeekday, formatShortMonthDay } from "@/lib/i18n/format";
import { getLocalizedThemeMeta } from "@/lib/i18n/themeLabels";
import type { ShareCardPayload } from "@/lib/shareCardCanvas";

const LOCAL_STORAGE_KEY = "music-log-app:songs:v1";
const LOCAL_PROFILE_KEY = "music-log-app:profile:v1";

type NavSection = "day" | "library" | "friends" | "favorites" | "insights";

interface SongListProps {
  initialSongs?: SongLog[];
  profile?: Profile | null;
  mode: "local" | "supabase";
  readOnly?: boolean;
  isSupabaseReady?: boolean;
  isAnonymous?: boolean;
}

function getTodayIso(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function formatSlashDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(y, m - 1, d);
  const weekdays = ["日", "月", "火", "水", "木", "金", "土"];
  return `${m}/${d}(${weekdays[date.getDay()]})`;
}

function isFriendSongLog(
  song: SongLog | null | undefined
): song is FriendSongLog {
  return Boolean(song && "author" in song && "reactions" in song);
}

function isDiscoverSong(song: SongLog | null | undefined): boolean {
  return Boolean(song && song.id.startsWith("discover-"));
}

function toggleListenedReaction(song: FriendSongLog): FriendSongLog {
  const emoji = "🎧" as const;
  const hasEntry = song.reactions.some((r) => r.emoji === emoji);
  const nextReactions = hasEntry
    ? song.reactions.map((r) => {
        if (r.emoji !== emoji) return r;
        const nextReacted = !r.reactedByMe;
        return {
          ...r,
          reactedByMe: nextReacted,
          count: Math.max(0, r.count + (nextReacted ? 1 : -1)),
        };
      })
    : [...song.reactions, { emoji, count: 1, reactedByMe: true }];
  return { ...song, reactions: nextReactions };
}

export function SongList({
  initialSongs,
  profile,
  mode,
  readOnly = false,
  isSupabaseReady = false,
  isAnonymous = false,
}: SongListProps) {
  const router = useRouter();
  const { locale, t } = useI18n();
  const { theme } = useTheme();
  const themeMeta = getLocalizedThemeMeta(theme.id, t);
  const formatDayHeading = useCallback(
    (isoDate: string) => formatDateWithWeekday(isoDate, locale),
    [locale]
  );
  const formatCompactDate = useCallback(
    (isoDate: string) =>
      locale === "ja"
        ? formatSlashDate(isoDate)
        : formatShortMonthDay(isoDate, locale),
    [locale]
  );
  const [songs, setSongs] = useState<SongLog[]>(initialSongs ?? []);
  const [currentProfile, setCurrentProfile] = useState<Profile>(
    profile ?? DEMO_PROFILE
  );
  const [hydrated, setHydrated] = useState(mode === "supabase" || readOnly);
  const [localSavedSongs, setLocalSavedSongs] = useState<SongLog[]>([]);
  const [isMigratingLocal, setIsMigratingLocal] = useState(false);
  const [migrationDismissed, setMigrationDismissed] = useState(false);

  const [activeSection, setActiveSection] = useState<NavSection>("day");
  const [viewMode, setViewMode] = useState<ViewMode>("date");
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>({
    mode: "thisMonth",
  });
  const [spotlightDate, setSpotlightDate] = useState<string>(() =>
    getTodayIso()
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [minRating, setMinRating] = useState<number>(0);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  // Floating Mini-Player state
  const [playingSongId, setPlayingSongId] = useState<string | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [externalPlayingSong, setExternalPlayingSong] =
    useState<SongLog | null>(null);
  const [externalQueue, setExternalQueue] = useState<SongLog[]>([]);
  const [friendsBadgeCount, setFriendsBadgeCount] = useState(0);

  const [selectedSong, setSelectedSong] = useState<SongLog | null>(null);
  const [selectedFriendGroup, setSelectedFriendGroup] = useState<
    FriendSongLog[]
  >([]);
  const friendReactionHandlerRef = useRef<((songId: string) => void) | null>(
    null
  );
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSong, setEditingSong] = useState<SongLog | null>(null);
  const [defaultFormDate, setDefaultFormDate] = useState<string | undefined>(
    undefined
  );

  const [isEnrichingAll, setIsEnrichingAll] = useState(false);
  const [enrichProgress, setEnrichProgress] = useState({ done: 0, total: 0 });
  const [toast, setToast] = useState<string | null>(null);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isShareHubOpen, setIsShareHubOpen] = useState(false);
  const [isThemeStudioOpen, setIsThemeStudioOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [isFavoritePickerOpen, setIsFavoritePickerOpen] = useState(false);
  const [openGiftsOnFriendsMount, setOpenGiftsOnFriendsMount] = useState(false);
  const [quizModalMode, setQuizModalMode] = useState<QuizMode | null>(null);
  const [dailyQuizHistory, setDailyQuizHistory] =
    useState<DailyQuizHistoryMap>({});
  const [friendsQuizData, setFriendsQuizData] = useState<{
    friends: Profile[];
    friendSongs: FriendSongLog[];
  }>({ friends: [], friendSongs: [] });
  const [hasLoadedFriendsQuizData, setHasLoadedFriendsQuizData] =
    useState(false);
  const [shareCard, setShareCard] = useState<{
    payload: ShareCardPayload;
    sharePath?: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const activeProfile = currentProfile;
  const [todayIso, setTodayIso] = useState<string>(() => getTodayIso());
  const prevTodayIsoRef = useRef<string>(todayIso);

  // Keep todayIso in sync across SSR UTC vs local TZ hydration,
  // midnight rollovers, and PWA / tab foreground resumes.
  useEffect(() => {
    let midnightTimer: ReturnType<typeof setTimeout> | null = null;

    const syncToday = () => {
      const freshToday = getTodayIso();
      if (freshToday !== prevTodayIsoRef.current) {
        const previousToday = prevTodayIsoRef.current;
        prevTodayIsoRef.current = freshToday;
        setTodayIso(freshToday);
        setSpotlightDate((current) =>
          !current || current === previousToday ? freshToday : current
        );
      }
    };

    const scheduleMidnightSync = () => {
      if (midnightTimer) clearTimeout(midnightTimer);
      const now = new Date();
      const nextMidnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
        0,
        0,
        1
      );
      const delayMs = Math.max(1000, nextMidnight.getTime() - now.getTime());
      midnightTimer = setTimeout(() => {
        syncToday();
        scheduleMidnightSync();
      }, delayMs);
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "hidden") return;
      syncToday();
      scheduleMidnightSync();
    };

    queueMicrotask(syncToday);
    scheduleMidnightSync();

    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    return () => {
      if (midnightTimer) clearTimeout(midnightTimer);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, []);

  useEffect(() => {
    if (profile) {
      queueMicrotask(() => {
        setCurrentProfile(profile);
      });
    }
    if (mode === "supabase") {
      try {
        window.localStorage.setItem("sounday_has_account", "1");
      } catch {
        // ignore storage errors
      }
    }
  }, [profile, mode]);

  // Load daily quiz history from localStorage for the active profile
  useEffect(() => {
    queueMicrotask(() => {
      setDailyQuizHistory(loadDailyQuizHistory(activeProfile.id));
    });
  }, [activeProfile.id]);

  const handleSaveDailyQuizAnswer = useCallback(
    (answer: DailyQuizAnswer) => {
      setDailyQuizHistory(saveDailyQuizAnswer(activeProfile.id, answer));
    },
    [activeProfile.id]
  );

  const playableTitleSongCount = useMemo(
    () => getPlayableUniqueSongs(songs).length,
    [songs]
  );

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  // Load from localStorage in local mode, or detect local songs for migration in supabase mode
  useEffect(() => {
    if (readOnly) return;
    queueMicrotask(() => {
      try {
        const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as SongLog[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            const userAddedOnly = parsed.filter(
              (s) => !String(s.id ?? "").startsWith("seed-")
            );
            if (mode === "local") {
              setSongs(userAddedOnly);
            } else if (userAddedOnly.length > 0) {
              setLocalSavedSongs(userAddedOnly);
            }
          }
        }
        if (mode === "local") {
          const rawProfile = window.localStorage.getItem(LOCAL_PROFILE_KEY);
          if (rawProfile) {
            const parsedProfile = JSON.parse(rawProfile) as Profile;
            if (parsedProfile?.username) {
              setCurrentProfile(parsedProfile);
            }
          }
        }
      } catch {
        // Ignore corrupt storage
      } finally {
        if (mode === "local") {
          setHydrated(true);
        }
      }
    });
  }, [mode, readOnly]);

  // Persist to localStorage in local mode
  useEffect(() => {
    if (mode !== "local" || readOnly || !hydrated) return;
    try {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(songs));
    } catch {
      // Ignore quota errors
    }
  }, [songs, mode, readOnly, hydrated]);

  // Keep selectedSong synced when songs update
  useEffect(() => {
    if (!selectedSong) return;
    const latest = songs.find((s) => s.id === selectedSong.id);
    if (latest && latest !== selectedSong) {
      queueMicrotask(() => {
        setSelectedSong(latest);
      });
    }
  }, [songs, selectedSong]);

  // All recorded dates grouped (descending)
  const allDatesGrouped = useMemo(() => {
    const map = new Map<string, SongLog[]>();
    for (const s of songs) {
      if (!map.has(s.listened_date)) map.set(s.listened_date, []);
      map.get(s.listened_date)!.push(s);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [songs]);

  const songCountByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const [date, list] of allDatesGrouped) {
      map.set(date, list.length);
    }
    return map;
  }, [allDatesGrouped]);

  const activeSpotlightDate = spotlightDate || todayIso;

  const activeSpotlightSongs = useMemo(() => {
    const found = allDatesGrouped.find(([d]) => d === activeSpotlightDate);
    return found ? found[1] : [];
  }, [allDatesGrouped, activeSpotlightDate]);

  // Previous (older, including today when viewing a future date) and Next (newer, including today) dates for < > arrows
  const prevRecordedDate = useMemo(() => {
    const candidates = new Set<string>(allDatesGrouped.map(([d]) => d));
    candidates.add(todayIso);
    const older = Array.from(candidates)
      .sort((a, b) => b.localeCompare(a))
      .find((d) => d < activeSpotlightDate);
    return older ?? null;
  }, [allDatesGrouped, activeSpotlightDate, todayIso]);

  const nextRecordedDate = useMemo(() => {
    const candidates = new Set<string>(allDatesGrouped.map(([d]) => d));
    candidates.add(todayIso);
    const newer = Array.from(candidates)
      .sort((a, b) => a.localeCompare(b))
      .find((d) => d > activeSpotlightDate);
    return newer ?? null;
  }, [allDatesGrouped, activeSpotlightDate, todayIso]);

  // Available months
  const currentMonth = todayIso.slice(0, 7);

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    for (const s of songs) {
      set.add(s.listened_date.slice(0, 7));
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [songs]);

  // All tags sorted by usage
  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of songs) {
      for (const t of s.tags) {
        counts.set(t, (counts.get(t) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([tag]) => tag);
  }, [songs]);

  const trackCountMap = useMemo(() => buildTrackCountMap(songs), [songs]);

  const latestFavoriteSongs = useMemo(
    () => getLatestRatedFavorites(songs).all.map((e) => e.song),
    [songs]
  );

  const favoritesCount = latestFavoriteSongs.length;

  // Period-filtered songs
  const monthSongs = useMemo(
    () => filterSongsByPeriod(songs, periodFilter, currentMonth),
    [songs, periodFilter, currentMonth]
  );

  const periodLabel = useMemo(
    () => formatPeriodLabel(periodFilter, currentMonth, { locale, t }),
    [periodFilter, currentMonth, locale, t]
  );

  const periodExplicitLabel = useMemo(
    () =>
      formatPeriodLabel(periodFilter, currentMonth, {
        explicitMonth: true,
        locale,
        t,
      }),
    [periodFilter, currentMonth, locale, t]
  );

  const periodDateStamp = useMemo(
    () => formatPeriodDateStamp(periodFilter, currentMonth),
    [periodFilter, currentMonth]
  );

  // Fully filtered songs for library
  const filteredSongs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return monthSongs.filter((song) => {
      if (minRating > 0 && (song.rating ?? 0) < minRating) return false;
      if (selectedTag && !song.tags.includes(selectedTag)) return false;
      if (q) {
        const hay = `${song.title} ${song.artist ?? ""} ${song.memo ?? ""} ${song.tags.join(
          " "
        )}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [monthSongs, minRating, selectedTag, searchQuery]);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, SongLog[]>();
    for (const song of filteredSongs) {
      if (!map.has(song.listened_date)) {
        map.set(song.listened_date, []);
      }
      map.get(song.listened_date)!.push(song);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filteredSongs]);

  const galleryTracks = useMemo(
    () => groupSongsByTrack(filteredSongs),
    [filteredSongs]
  );

  const missingArtworkCount = useMemo(
    () => songs.filter((s) => !s.artwork_url).length,
    [songs]
  );

  const activeFilterCount = (minRating > 0 ? 1 : 0) + (selectedTag ? 1 : 0);

  // Floating Mini-Player queue & controls
  const playableQueue = useMemo(() => {
    if (externalQueue.length > 0 && externalPlayingSong) {
      return externalQueue.filter((s) => Boolean(s.preview_url));
    }
    const source =
      activeSection === "day"
        ? activeSpotlightSongs
        : activeSection === "favorites"
        ? latestFavoriteSongs
        : activeSection === "library" && viewMode === "gallery"
        ? galleryTracks.map((g) => g.representative)
        : filteredSongs;
    const withPreview = source.filter((s) => Boolean(s.preview_url));
    if (withPreview.length > 0) return withPreview;
    return songs.filter((s) => Boolean(s.preview_url));
  }, [
    activeSection,
    viewMode,
    activeSpotlightSongs,
    latestFavoriteSongs,
    galleryTracks,
    filteredSongs,
    songs,
    externalQueue,
    externalPlayingSong,
  ]);

  const playingSong = useMemo(() => {
    if (!playingSongId) return null;
    return (
      songs.find((s) => s.id === playingSongId) ??
      (externalPlayingSong?.id === playingSongId
        ? externalPlayingSong
        : null) ??
      externalQueue.find((s) => s.id === playingSongId) ??
      null
    );
  }, [songs, playingSongId, externalPlayingSong, externalQueue]);

  const playingIndex = useMemo(
    () => playableQueue.findIndex((s) => s.id === playingSongId),
    [playableQueue, playingSongId]
  );

  const handleQuickPlay = useCallback(
    (song: SongLog) => {
      if (!song.preview_url) return;
      if (playingSongId === song.id) {
        setIsAudioPlaying((prev) => !prev);
      } else {
        setExternalPlayingSong(null);
        setExternalQueue([]);
        setPlayingSongId(song.id);
        setIsAudioPlaying(true);
      }
    },
    [
      playingSongId,
      setIsAudioPlaying,
      setExternalPlayingSong,
      setExternalQueue,
      setPlayingSongId,
    ]
  );

  const handlePlayExternalSong = useCallback(
    (song: SongLog, queue?: SongLog[]) => {
      if (!song.preview_url) return;
      if (playingSongId === song.id) {
        setIsAudioPlaying((prev) => !prev);
      } else {
        setExternalPlayingSong(song);
        setExternalQueue(queue && queue.length > 0 ? queue : [song]);
        setPlayingSongId(song.id);
        setIsAudioPlaying(true);
      }
    },
    [
      playingSongId,
      setIsAudioPlaying,
      setExternalPlayingSong,
      setExternalQueue,
      setPlayingSongId,
    ]
  );

  const handlePrevTrack = useCallback(() => {
    if (playingIndex > 0) {
      const target = playableQueue[playingIndex - 1];
      setPlayingSongId(target.id);
      if (externalPlayingSong) setExternalPlayingSong(target);
      setIsAudioPlaying(true);
    }
  }, [
    playingIndex,
    playableQueue,
    externalPlayingSong,
    setPlayingSongId,
    setExternalPlayingSong,
    setIsAudioPlaying,
  ]);

  const handleNextTrack = useCallback(() => {
    if (playingIndex >= 0 && playingIndex < playableQueue.length - 1) {
      const target = playableQueue[playingIndex + 1];
      setPlayingSongId(target.id);
      if (externalPlayingSong) setExternalPlayingSong(target);
      setIsAudioPlaying(true);
    }
  }, [
    playingIndex,
    playableQueue,
    externalPlayingSong,
    setPlayingSongId,
    setExternalPlayingSong,
    setIsAudioPlaying,
  ]);

  const unifiedAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioPlayer = useUnifiedAudioPlayer({
    audioRef: unifiedAudioRef,
    song: playingSong,
    isPlaying: isAudioPlaying,
    hasNext: playingIndex >= 0 && playingIndex < playableQueue.length - 1,
    onNext: handleNextTrack,
    onPlayingStateChange: setIsAudioPlaying,
  });

  const activeSelectedSong = useMemo(() => {
    if (!selectedSong) return null;
    return songs.find((s) => s.id === selectedSong.id) ?? selectedSong;
  }, [selectedSong, songs]);

  const activeSelectedFriendSong = isFriendSongLog(activeSelectedSong)
    ? activeSelectedSong
    : null;
  const activeSelectedDiscoverSong = isDiscoverSong(activeSelectedSong)
    ? activeSelectedSong
    : null;
  const isDetailReadOnly =
    readOnly ||
    Boolean(activeSelectedFriendSong) ||
    Boolean(activeSelectedDiscoverSong);

  const selectedOwnHistory = useMemo(() => {
    if (
      !activeSelectedSong ||
      activeSelectedFriendSong ||
      activeSelectedDiscoverSong
    ) {
      return [];
    }
    return findTrackHistory(songs, activeSelectedSong);
  }, [
    activeSelectedSong,
    activeSelectedFriendSong,
    activeSelectedDiscoverSong,
    songs,
  ]);

  const isSelectedAlreadyLoggedToday = useMemo(() => {
    if (
      !activeSelectedSong ||
      (!activeSelectedFriendSong && !activeSelectedDiscoverSong)
    ) {
      return false;
    }
    return Boolean(
      findSameDayDuplicate(songs, {
        listened_date: todayIso,
        title: activeSelectedSong.title,
        artist: activeSelectedSong.artist,
      })
    );
  }, [
    activeSelectedSong,
    activeSelectedFriendSong,
    activeSelectedDiscoverSong,
    songs,
    todayIso,
  ]);

  const handleSelectOwnSong = (song: SongLog) => {
    setSelectedFriendGroup([]);
    setSelectedSong(song);
  };

  const handleSelectFriendSong = (
    song: FriendSongLog,
    groupSongs?: FriendSongLog[]
  ) => {
    setSelectedFriendGroup(
      groupSongs && groupSongs.length > 1 ? groupSongs : []
    );
    setSelectedSong(song);
  };

  const handleRegisterFriendReactionHandler = useCallback(
    (handler: ((songId: string) => void) | null) => {
      friendReactionHandlerRef.current = handler;
    },
    []
  );

  const handleToggleDetailReaction = async (target: SongLog) => {
    if (!isFriendSongLog(target)) return;
    const songId = target.id;

    setSelectedSong((prev) =>
      isFriendSongLog(prev) && prev.id === songId
        ? toggleListenedReaction(prev)
        : prev
    );
    setSelectedFriendGroup((prev) =>
      prev.map((item) =>
        item.id === songId ? toggleListenedReaction(item) : item
      )
    );
    setExternalPlayingSong((prev) =>
      isFriendSongLog(prev) && prev.id === songId
        ? toggleListenedReaction(prev)
        : prev
    );
    setExternalQueue((prev) =>
      prev.map((item) =>
        isFriendSongLog(item) && item.id === songId
          ? toggleListenedReaction(item)
          : item
      )
    );

    if (friendReactionHandlerRef.current) {
      friendReactionHandlerRef.current(songId);
      return;
    }

    if (mode === "supabase") {
      const res = await toggleSongReactionAction(songId, "🎧");
      if (res.error) {
        showToast(t("friends.toastError", { error: res.error }));
      }
    }
  };

  const canOpenPlayingDetail = Boolean(
    playingSong &&
      (songs.some((s) => s.id === playingSong.id) ||
        isFriendSongLog(playingSong) ||
        isDiscoverSong(playingSong))
  );

  const spotlightHeroArtwork =
    (playingSong && isAudioPlaying && playingSong.artwork_url) ||
    activeSpotlightSongs.find((s) => Boolean(s.artwork_url))?.artwork_url ||
    null;

  const openRecordModal = () => {
    setEditingSong(null);
    setDefaultFormDate(
      activeSection === "day" ? activeSpotlightDate || todayIso : todayIso
    );
    setIsFormOpen(true);
  };

  // Handle push notification deep links (/?open=gifts or /?open=add)
  useEffect(() => {
    if (readOnly || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const openTarget = params.get("open");
    if (!openTarget) return;

    if (openTarget === "gifts") {
      queueMicrotask(() => {
        setActiveSection("friends");
        setOpenGiftsOnFriendsMount(true);
      });
    } else if (openTarget === "add") {
      queueMicrotask(() => {
        setEditingSong(null);
        setDefaultFormDate(todayIso);
        setIsFormOpen(true);
      });
    }

    params.delete("open");
    const nextSearch = params.toString();
    const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;
    window.history.replaceState(null, "", nextUrl);
  }, [readOnly, todayIso]);

  // CRUD handlers
  const handleSaveSong = async (input: SongLogInput, editingId?: string) => {
    if (findSameDayDuplicate(songs, input, editingId)) {
      throw new Error(t("errors.sameDayDuplicate"));
    }

    if (mode === "supabase") {
      if (editingId) {
        const res = await updateSongAction(editingId, input);
        if (res.error) throw new Error(res.error);
        if (res.data) {
          setSongs((prev) =>
            prev.map((s) => (s.id === editingId ? res.data! : s))
          );
          showToast(t("songs.toastUpdated"));
        }
      } else {
        const res = await createSongAction(input);
        if (res.error) throw new Error(res.error);
        if (res.data) {
          setSongs((prev) => [res.data!, ...prev]);
          setSpotlightDate(res.data.listened_date);
          setActiveSection("day");
          showToast(t("songs.toastRecorded", { title: res.data.title }));
        }
      }
      return;
    }

    if (editingId) {
      setSongs((prev) =>
        prev.map((s) => (s.id === editingId ? { ...s, ...input } : s))
      );
      showToast(t("songs.toastUpdated"));
    } else {
      const created: SongLog = {
        ...input,
        id:
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `local-${Date.now()}`,
        user_id: activeProfile.id,
        created_at: new Date().toISOString(),
      };
      setSongs((prev) => [created, ...prev]);
      setSpotlightDate(created.listened_date);
      setActiveSection("day");
      showToast(t("songs.toastRecorded", { title: created.title }));
    }
  };

  const handleQuickAddRecommended = async (input: SongLogInput) => {
    if (findSameDayDuplicate(songs, input)) {
      showToast(t("songs.toastAlreadyRecordedToday", { title: input.title }));
      return;
    }

    if (mode === "supabase") {
      const res = await createSongAction(input);
      if (res.error) {
        showToast(t("songs.toastAddError", { error: res.error }));
        return;
      }
      if (res.data) {
        setSongs((prev) => [res.data!, ...prev]);
        showToast(t("songs.toastAddedToday", { title: res.data.title }));
      }
      return;
    }

    const created: SongLog = {
      ...input,
      id:
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `rec-${Date.now()}`,
      user_id: activeProfile.id,
      created_at: new Date().toISOString(),
    };
    setSongs((prev) => [created, ...prev]);
    showToast(t("songs.toastAddedToday", { title: created.title }));
  };

  const handleDeleteSong = async (id: string) => {
    if (mode === "supabase") {
      const res = await deleteSongAction(id);
      if (res.error) {
        showToast(t("songs.toastDeleteError", { error: res.error }));
        return;
      }
    }
    if (playingSongId === id) {
      setPlayingSongId(null);
      setIsAudioPlaying(false);
    }
    setSongs((prev) => prev.filter((s) => s.id !== id));
    showToast(t("songs.toastDeleted"));
  };

  const handleQuickEnrich = async (
    song: SongLog,
    patch: Partial<SongLogInput>
  ) => {
    if (mode === "supabase") {
      const res = await updateSongAction(song.id, patch);
      if (res.data) {
        setSongs((prev) =>
          prev.map((s) => (s.id === song.id ? res.data! : s))
        );
      }
      return;
    }
    setSongs((prev) =>
      prev.map((s) => (s.id === song.id ? { ...s, ...patch } : s))
    );
  };

  const handleEnrichAllMissing = async () => {
    const targets = songs.filter((s) => !s.artwork_url);
    if (targets.length === 0) return;

    setIsEnrichingAll(true);
    setEnrichProgress({ done: 0, total: targets.length });
    let updatedCount = 0;

    for (let i = 0; i < targets.length; i++) {
      const song = targets[i];
      try {
        const q = song.artist ? `${song.title} ${song.artist}` : song.title;
        const res = await fetch(
          `/api/itunes?q=${encodeURIComponent(q)}&limit=1`
        );
        if (res.ok) {
          const data = (await res.json()) as { results?: ITunesTrack[] };
          const best = data.results?.[0];
          if (best) {
            const patch: Partial<SongLogInput> = {
              artist: song.artist || best.artist || null,
              artwork_url: best.artworkUrl || null,
              preview_url: best.previewUrl || null,
              external_url: best.externalUrl || null,
              tags:
                song.tags.length === 0 && best.primaryGenreName
                  ? [best.primaryGenreName]
                  : song.tags,
            };
            await handleQuickEnrich(song, patch);
            updatedCount++;
          }
        }
      } catch {
        // Continue to next song
      }
      setEnrichProgress({ done: i + 1, total: targets.length });
    }

    setIsEnrichingAll(false);
    showToast(t("songs.toastEnriched", { count: updatedCount }));
  };

  const handleExcelImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = await parseExcelSongs(file);
      if (imported.length === 0) {
        showToast(t("songs.toastExcelEmpty"));
        return;
      }

      const existingKeys = new Set(
        songs.map((s) => `${s.listened_date}::${getSongTrackKey(s)}`)
      );
      const fresh: SongLogInput[] = [];
      for (const item of imported) {
        const key = `${item.listened_date}::${getSongTrackKey(item)}`;
        if (existingKeys.has(key)) continue;
        existingKeys.add(key);
        fresh.push(item);
      }

      if (fresh.length === 0) {
        showToast(t("songs.toastAllAlreadyRegistered"));
        return;
      }

      if (mode === "supabase") {
        const res = await bulkCreateSongsAction(fresh);
        if (res.error) {
          showToast(t("songs.toastImportError", { error: res.error }));
        } else {
          const created = res.data ?? [];
          setSongs((prev) => [...created, ...prev]);
          showToast(t("songs.toastExcelImported", { count: created.length }));
        }
      } else {
        const newLogs: SongLog[] = fresh.map((item, idx) => ({
          ...item,
          id: `excel-${Date.now()}-${idx}`,
          user_id: activeProfile.id,
          created_at: new Date().toISOString(),
        }));
        setSongs((prev) => [...newLogs, ...prev]);
        showToast(t("songs.toastExcelImported", { count: newLogs.length }));
      }
    } catch {
      showToast(t("songs.toastExcelReadError"));
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const localPendingSongs = useMemo(() => {
    if (mode !== "supabase" || readOnly || localSavedSongs.length === 0) {
      return [];
    }
    const existingKeys = new Set(
      songs.map((s) => `${s.listened_date}::${s.title.trim().toLowerCase()}`)
    );
    return localSavedSongs.filter(
      (s) =>
        !existingKeys.has(
          `${s.listened_date}::${s.title.trim().toLowerCase()}`
        )
    );
  }, [mode, readOnly, localSavedSongs, songs]);

  const handleMigrateToCloud = async (
    sourceSongs: SongLog[],
    sourceLabel: string
  ) => {
    if (mode !== "supabase" || isMigratingLocal || sourceSongs.length === 0) {
      return;
    }

    const existingKeys = new Set(
      songs.map((s) => `${s.listened_date}::${s.title.trim().toLowerCase()}`)
    );
    const freshInputs: SongLogInput[] = sourceSongs
      .filter(
        (s) =>
          !existingKeys.has(
            `${s.listened_date}::${s.title.trim().toLowerCase()}`
          )
      )
      .map((s) => ({
        listened_date: s.listened_date,
        title: s.title,
        artist: s.artist,
        artwork_url: s.artwork_url,
        preview_url: s.preview_url,
        external_url: s.external_url,
        rating: s.rating,
        tags: s.tags ?? [],
        memo: s.memo,
        bpm: s.bpm,
        musical_key: s.musical_key,
        is_public: s.is_public,
      }));

    if (freshInputs.length === 0) {
      showToast(t("songs.toastAllInCloud"));
      setMigrationDismissed(true);
      return;
    }

    setIsMigratingLocal(true);
    try {
      const res = await bulkCreateSongsAction(freshInputs);
      if (res.error) {
        showToast(t("songs.toastMigrateError", { error: res.error }));
        return;
      }
      const created = res.data ?? [];
      setSongs((prev) => [...created, ...prev]);
      setLocalSavedSongs([]);
      setMigrationDismissed(true);
      showToast(
        t("songs.toastMigrated", {
          source: sourceLabel,
          count: created.length,
        })
      );
    } finally {
      setIsMigratingLocal(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = createClient();
    if (!supabase) return;
    if (isAnonymous && songs.length === 0) {
      try {
        await supabase.rpc("delete_my_empty_guest_account");
      } catch {
        // Ignore if migration 004 is not applied yet; continue signing out
      }
    }
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const persistLocalProfile = (next: Profile) => {
    if (mode !== "local") return;
    try {
      window.localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  };

  const handleSaveFavoriteSong = async (favorite: FavoriteSong | null) => {
    const updated: Profile = { ...activeProfile, favorite_song: favorite };
    if (mode === "local") {
      setCurrentProfile(updated);
      persistLocalProfile(updated);
      showToast(
        favorite
          ? t("songs.toastFavSet", { title: favorite.title })
          : t("songs.toastFavCleared")
      );
      return;
    }

    const res = await updateFavoriteSongAction(favorite);
    if (res.error) {
      showToast(t("songs.toastSaveError", { error: res.error }));
      return;
    }
    setCurrentProfile(updated);
    showToast(
      favorite
        ? t("songs.toastFavSet", { title: favorite.title })
        : t("songs.toastFavCleared")
    );
    router.refresh();
  };

  const handleToggleFavoriteAvatar = async (useAsAvatar: boolean) => {
    const fav = activeProfile.favorite_song;
    if (!fav) return;
    await handleSaveFavoriteSong({ ...fav, use_as_avatar: useAsAvatar });
  };

  const handleFriendsQuizDataChange = useCallback(
    (payload: { friends: Profile[]; friendSongs: FriendSongLog[] }) => {
      setFriendsQuizData(payload);
      setHasLoadedFriendsQuizData(true);
    },
    []
  );

  const openQuizModal = useCallback(
    (nextMode: QuizMode) => {
      // Pause background mini-player so quiz preview audio never overlaps
      setIsAudioPlaying(false);
      setQuizModalMode(nextMode);

      if (!readOnly && !hasLoadedFriendsQuizData) {
        const collectMembers = (
          friendsList: { friend: Profile }[],
          songsList: FriendSongLog[]
        ): Profile[] => {
          const map = new Map<string, Profile>();
          for (const f of friendsList) map.set(f.friend.id, f.friend);
          for (const s of songsList) {
            if (!map.has(s.author.id)) map.set(s.author.id, s.author);
          }
          return Array.from(map.values());
        };

        if (mode === "local") {
          const demo = buildDemoFriendsData(activeProfile);
          setFriendsQuizData({
            friends: collectMembers(demo.friends, demo.friendSongs),
            friendSongs: demo.friendSongs,
          });
          setHasLoadedFriendsQuizData(true);
        } else if (isSupabaseReady) {
          getFriendsOverviewAction()
            .then((res) => {
              if (res.data) {
                setFriendsQuizData({
                  friends: collectMembers(
                    res.data.friends,
                    res.data.friendSongs
                  ),
                  friendSongs: res.data.friendSongs,
                });
                setHasLoadedFriendsQuizData(true);
              }
            })
            .catch(() => {
              // ignore fetch failure
            });
        }
      }
    },
    [
      readOnly,
      hasLoadedFriendsQuizData,
      mode,
      activeProfile,
      isSupabaseReady,
      setIsAudioPlaying,
      setQuizModalMode,
    ]
  );

  const handleSelectNavSection = (section: NavSection) => {
    if (section === "day" && activeSection === "day") {
      setSpotlightDate(todayIso);
    }
    setActiveSection(section);
  };

  const navItems: {
    id: NavSection;
    label: string;
    mobileLabel: string;
    icon: typeof CalendarDays;
    badge?: number;
  }[] = [
    {
      id: "day",
      label: t("nav.day"),
      mobileLabel: t("nav.day"),
      icon: CalendarDays,
    },
    {
      id: "library",
      label: t("nav.library"),
      mobileLabel: t("nav.library"),
      icon: Library,
      badge: songs.length,
    },
    ...(!readOnly
      ? [
          {
            id: "friends" as NavSection,
            label: t("nav.friends"),
            mobileLabel: t("nav.friends"),
            icon: Users,
            badge: friendsBadgeCount > 0 ? friendsBadgeCount : undefined,
          },
        ]
      : []),
    {
      id: "favorites",
      label: t("nav.favorites"),
      mobileLabel: t("nav.favorites"),
      icon: Star,
      badge: favoritesCount > 0 ? favoritesCount : undefined,
    },
    {
      id: "insights",
      label: t("nav.insights"),
      mobileLabel: t("nav.insights"),
      icon: BarChart3,
    },
  ];

  return (
    <div
      className={`min-h-screen ${
        playingSong ? "pb-36 lg:pb-24" : "pb-24 lg:pb-12"
      }`}
    >
      {/* Hidden Excel File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls"
        onChange={handleExcelImport}
        className="hidden"
      />

      {/* ================================================================
          DESKTOP LEFT LIQUID GLASS SIDEBAR (lg+)
         ================================================================ */}
      <aside className="liquid-glass-strong fixed top-4 bottom-4 left-4 z-30 hidden w-[236px] flex-col justify-between rounded-[28px] p-4 lg:flex">
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Brand */}
          <Link href="/" className={`${readOnly ? "mb-3" : "mb-6"} flex items-center gap-2.5 px-1`}>
            <SoundayIcon className="h-9 w-9" />
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold tracking-tight text-white">
                {readOnly
                  ? activeProfile.display_name || activeProfile.username
                  : "Sounday"}
              </h1>
              <div className="text-[10px] font-medium text-white/50">
                {readOnly
                  ? `@${activeProfile.username}`
                  : mode === "supabase"
                    ? isAnonymous
                      ? t("nav.guestAccount")
                      : t("nav.cloudSync")
                    : t("nav.localStudio")}
              </div>
            </div>
          </Link>

          {readOnly && (
            <Link
              href="/"
              className="liquid-pill mb-5 inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold text-white transition active:scale-95"
            >
              <Home className="h-3.5 w-3.5 shrink-0" />
              {t("share.backToSounday")}
            </Link>
          )}

          {/* Primary Navigation */}
          <nav aria-label={t("nav.mainAria")} className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectNavSection(item.id)}
                  className={`flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-left text-xs font-bold transition cursor-pointer ${
                    active
                      ? "liquid-pill-active"
                      : "text-white/75 hover:bg-white/[0.08] hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                        active
                          ? "bg-black/12 text-zinc-900"
                          : "bg-white/10 text-white/70"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Sidebar Quick Tags */}
          {allTags.length > 0 && (
            <div className="mt-6 min-h-0 flex-1 overflow-y-auto border-t border-white/10 pt-4">
              <div className="mb-2 flex items-center gap-1.5 px-2 text-[10px] font-bold tracking-wider text-white/45 uppercase">
                <Hash className="h-3 w-3" />
                {t("nav.browseTags")}
              </div>
              <div className="space-y-0.5">
                {allTags.slice(0, 6).map((tag) => {
                  const isTagActive =
                    activeSection === "library" && selectedTag === tag;
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        setSelectedTag(tag);
                        setActiveSection("library");
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-left text-xs font-medium transition cursor-pointer ${
                        isTagActive
                          ? "bg-white/15 text-white"
                          : "text-white/65 hover:bg-white/[0.06] hover:text-white"
                      }`}
                    >
                      <span className="truncate">#{tag}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar Bottom Actions */}
        <div className="mt-4 space-y-2 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={() => setIsThemeStudioOpen(true)}
            className="liquid-pill flex w-full items-center justify-between gap-2 rounded-full px-3.5 py-2 text-xs font-semibold text-white transition active:scale-95 cursor-pointer"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Palette className="h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span className="truncate">{t("nav.themeAndFont")}</span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full ring-1 ring-white/30"
                style={{ background: theme.previewAccent }}
              />
              <span className="text-[10px] text-white/65">{themeMeta.name}</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsShareHubOpen(true)}
            className="liquid-pill flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold text-white transition active:scale-95 cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5 text-rose-300" />
            {t("nav.shareStudio")}
          </button>

          {!readOnly && (
            <button
              type="button"
              onClick={() => setIsAccountMenuOpen(true)}
              className="flex w-full items-center gap-2.5 rounded-2xl px-2 py-2 text-left transition hover:bg-white/[0.08] cursor-pointer"
              title={t("nav.accountMenu")}
            >
              <span className="relative inline-flex shrink-0">
                <ProfileAvatar
                  profile={activeProfile}
                  className="h-8 w-8 text-xs ring-1 ring-white/20"
                />
                {mode === "supabase" && (
                  <span
                    className={`absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[#0c0e1c] ${
                      isAnonymous ? "bg-amber-400" : "bg-emerald-400"
                    }`}
                  />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-white/90">
                  {activeProfile.display_name || activeProfile.username}
                </p>
                <p className="truncate text-[10px] text-white/45">
                  @{activeProfile.username}
                </p>
              </div>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-white/40" />
            </button>
          )}

          {!readOnly && isSupabaseReady && mode === "local" && (
            <Link
              href="/login"
              className="flex w-full items-center justify-center gap-1.5 rounded-full py-2 text-xs font-medium text-white/60 transition hover:bg-white/[0.06] hover:text-white"
            >
              <LogIn className="h-3.5 w-3.5" />
              {t("nav.cloudLogin")}
            </Link>
          )}
        </div>
      </aside>

      {/* ================================================================
          MOBILE SLIM FLOATING HEADER (< lg)
         ================================================================ */}
      <div className="sticky top-[calc(env(safe-area-inset-top)+0.625rem)] z-30 mx-auto max-w-6xl px-3 lg:hidden">
        <header className="liquid-glass-strong flex items-center justify-between gap-2 rounded-full px-3 py-2">
          {readOnly ? (
            <div className="flex min-w-0 items-center gap-2">
              <Link
                href="/"
                className="liquid-pill inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white transition active:scale-95"
                aria-label={t("share.backToSounday")}
                title={t("share.backToSounday")}
              >
                <Home className="h-4 w-4" />
              </Link>
              <h1 className="truncate text-sm font-bold tracking-tight text-white">
                {activeProfile.display_name || activeProfile.username}
              </h1>
            </div>
          ) : (
            <Link href="/" className="flex min-w-0 items-center gap-2">
              <SoundayIcon className="h-8 w-8" />
              <h1 className="whitespace-nowrap text-sm font-bold tracking-tight text-white">
                Sounday
              </h1>
            </Link>
          )}

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsThemeStudioOpen(true)}
              aria-label={t("nav.themeAndFontAria")}
              title={t("nav.themeAndFontTitle", { theme: themeMeta.name })}
              className="liquid-pill relative inline-flex h-8 w-8 items-center justify-center rounded-full text-white transition active:scale-95 cursor-pointer"
            >
              <Palette className="h-3.5 w-3.5" />
              <span
                className="absolute right-1 bottom-1 h-2 w-2 rounded-full ring-1 ring-white/50"
                style={{ background: theme.previewAccent }}
              />
            </button>

            <button
              type="button"
              onClick={() => setIsShareHubOpen(true)}
              className="liquid-pill inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-white transition active:scale-95 cursor-pointer"
              title={t("nav.shareTooltip")}
            >
              <Share2 className="h-3.5 w-3.5 text-rose-300" />
              <span>{t("nav.shareShort")}</span>
            </button>

            {!readOnly && (
              <button
                type="button"
                onClick={() => setIsAccountMenuOpen(true)}
                aria-label={t("nav.accountMenu")}
                title={t("nav.account")}
                className="relative inline-flex h-8 w-8 items-center justify-center rounded-full transition active:scale-95 cursor-pointer"
              >
                <ProfileAvatar
                  profile={activeProfile}
                  className="h-8 w-8 text-xs ring-1 ring-white/25"
                />
                {mode === "supabase" && (
                  <span
                    className={`absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[#121424] ${
                      isAnonymous ? "bg-amber-400" : "bg-emerald-400"
                    }`}
                  />
                )}
              </button>
            )}
          </div>
        </header>
      </div>

      {/* ================================================================
          MAIN CONTENT AREA (offset by sidebar on lg+)
         ================================================================ */}
      <main className="mx-auto max-w-6xl px-3 pt-3.5 sm:px-5 lg:max-w-none lg:py-4 lg:pr-6 lg:pl-[268px]">
        <div className="mx-auto max-w-5xl">
          {/* Cloud Migration Banner (only when user-added local songs exist) */}
          {!readOnly &&
            mode === "supabase" &&
            !migrationDismissed &&
            localPendingSongs.length > 0 && (
              <div className="liquid-glass-strong mb-4 flex flex-col gap-3 rounded-3xl border border-rose-400/25 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-300">
                    <CloudUpload className="h-4.5 w-4.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">
                      {t("songs.localPendingTitle", {
                        count: localPendingSongs.length,
                      })}
                    </p>
                    <p className="mt-0.5 text-xs text-white/65">
                      {t("songs.localPendingDesc")}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2 pl-12 sm:pl-0">
                  <button
                    type="button"
                    disabled={isMigratingLocal}
                    onClick={() =>
                      handleMigrateToCloud(
                        localPendingSongs,
                        t("songs.localSourceLabel")
                      )
                    }
                    className="liquid-cta inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white transition active:scale-95 disabled:opacity-60 cursor-pointer"
                  >
                    {isMigratingLocal ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CloudUpload className="h-3.5 w-3.5" />
                    )}
                    {t("songs.localMigrateButton", {
                      count: localPendingSongs.length,
                    })}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMigrationDismissed(true)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white/50 transition hover:bg-white/10 hover:text-white cursor-pointer"
                    aria-label={t("common.close")}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          {/* ------------------------------------------------------------
              VIEW 1: 「その日」 (Day Spotlight + Calendar)
             ------------------------------------------------------------ */}
          {activeSection === "day" && (
            <section className="liquid-glass-strong relative overflow-hidden rounded-[28px] sm:rounded-[32px]">
              {spotlightHeroArtwork && (
                <div className="pointer-events-none absolute inset-0 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={spotlightHeroArtwork}
                    alt=""
                    className={`h-full w-full scale-125 object-cover blur-3xl transition-opacity duration-500 ${
                      theme.mode === "light"
                        ? "opacity-14 saturate-115"
                        : "opacity-32 saturate-150"
                    }`}
                  />
                  <div
                    className={`absolute inset-0 bg-gradient-to-b ${
                      theme.mode === "light"
                        ? "from-white/35 via-white/55 to-white/75"
                        : "from-black/15 via-black/35 to-black/60"
                    }`}
                  />
                </div>
              )}

              <div className="relative p-3.5 sm:p-6">
                {/* < Date Pill > Navigator */}
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5 sm:mb-5">
                  <div className="flex w-full items-center justify-between gap-1.5 sm:w-auto sm:justify-start sm:gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        prevRecordedDate && setSpotlightDate(prevRecordedDate)
                      }
                      disabled={!prevRecordedDate}
                      aria-label={t("songs.prevRecordedDateAria")}
                      title={
                        prevRecordedDate
                          ? t("songs.prevRecordedDateTitle", {
                              date: formatDayHeading(prevRecordedDate),
                            })
                          : t("songs.noEarlierRecords")
                      }
                      className="liquid-pill flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white transition active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer sm:h-10 sm:w-10"
                    >
                      <ChevronLeft className="h-4.5 w-4.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsCalendarOpen(true)}
                      aria-label={t("songs.pickDateFromCalendarAria")}
                      className="liquid-pill group flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-white transition active:scale-[0.98] cursor-pointer sm:flex-none sm:gap-2 sm:px-5 sm:py-2"
                    >
                      <CalendarDays className="h-4 w-4 shrink-0 text-rose-300" />
                      {activeSpotlightDate === todayIso && (
                        <span className="hidden shrink-0 whitespace-nowrap rounded-full bg-rose-500/25 px-2 py-0.5 text-[10px] font-bold tracking-wider text-rose-200 uppercase ring-1 ring-rose-400/35 sm:inline-block">
                          TODAY
                        </span>
                      )}
                      <h2 className="whitespace-nowrap text-[clamp(13px,3.8vw,16px)] font-bold tracking-tight text-white tabular-nums sm:text-lg">
                        {formatCompactDate(activeSpotlightDate)}
                      </h2>
                      <span className="shrink-0 whitespace-nowrap rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-semibold text-white/90 tabular-nums">
                        {t("common.songsUnit", {
                          count: activeSpotlightSongs.length,
                        })}
                      </span>
                      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-white/55 transition group-hover:translate-y-0.5 group-hover:text-white" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        nextRecordedDate && setSpotlightDate(nextRecordedDate)
                      }
                      disabled={!nextRecordedDate}
                      aria-label={t("songs.nextRecordedDateAria")}
                      title={
                        nextRecordedDate
                          ? t("songs.nextRecordedDateTitle", {
                              date: formatDayHeading(nextRecordedDate),
                            })
                          : t("songs.noNewerRecords")
                      }
                      className="liquid-pill flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white transition active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer sm:h-10 sm:w-10"
                    >
                      <ChevronRight className="h-4.5 w-4.5" />
                    </button>

                    {activeSpotlightDate !== todayIso && (
                      <button
                        type="button"
                        onClick={() => setSpotlightDate(todayIso)}
                        className="liquid-pill shrink-0 whitespace-nowrap rounded-full px-2.5 py-2 text-xs font-semibold text-rose-200 transition active:scale-95 cursor-pointer sm:px-3"
                      >
                        {t("calendar.today")}
                      </button>
                    )}
                  </div>

                  {!readOnly && missingArtworkCount > 0 && (
                    <button
                      type="button"
                      onClick={handleEnrichAllMissing}
                      disabled={isEnrichingAll}
                      className="liquid-cta inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[11px] font-bold text-white disabled:opacity-60 cursor-pointer"
                    >
                      {isEnrichingAll ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" />
                          {enrichProgress.done}/{enrichProgress.total}
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3 w-3" />
                          {t("songs.enrichAllButton", {
                            count: missingArtworkCount,
                          })}
                        </>
                      )}
                    </button>
                  )}
                </div>

                {/* Clean Minimal Jacket Grid */}
                {activeSpotlightSongs.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-[24px] border border-dashed border-white/20 bg-black/15 px-4 py-14 text-center">
                    <Disc3 className="h-11 w-11 text-white/40" />
                    <p className="mt-3 text-sm font-semibold text-white/90">
                      {activeSpotlightDate === todayIso
                        ? t("songs.emptyTodayTitle")
                        : t("songs.emptyDateTitle", {
                            date: formatDayHeading(activeSpotlightDate),
                          })}
                    </p>
                    <p className="mt-1 text-xs text-white/55">
                      {t("songs.emptyDaySubtitle")}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      {!readOnly && (
                        <button
                          type="button"
                          onClick={openRecordModal}
                          className="liquid-cta inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold text-white cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5 shrink-0" />
                          {activeSpotlightDate === todayIso
                            ? t("songs.recordFirstToday")
                            : t("songs.recordOnThisDay")}
                        </button>
                      )}
                      {prevRecordedDate && (
                        <button
                          type="button"
                          onClick={() => setSpotlightDate(prevRecordedDate)}
                          className="liquid-pill inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold text-white/85 tabular-nums transition active:scale-95 cursor-pointer"
                        >
                          <ChevronLeft className="h-3.5 w-3.5 shrink-0" />
                          {t("songs.viewPreviousRecord", {
                            date: prevRecordedDate.replace(/-/g, "/"),
                          })}
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-x-3.5 gap-y-5 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-5 xl:grid-cols-4">
                    {activeSpotlightSongs.map((song, idx) => (
                      <SongCard
                        key={song.id}
                        song={song}
                        viewMode="immersive"
                        indexInDay={idx}
                        isCurrentlyPlaying={
                          playingSongId === song.id && isAudioPlaying
                        }
                        onSelect={handleSelectOwnSong}
                        onQuickPlay={handleQuickPlay}
                      />
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ------------------------------------------------------------
              VIEW 2: 「ライブラリ」 (Search, Filter, Date List / Gallery)
             ------------------------------------------------------------ */}
          {activeSection === "library" && (
            <div className="space-y-4">
              {/* Search, Month & View Controls */}
              <section className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative min-w-[180px] flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-white/55" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t("songs.searchPlaceholder")}
                      className="liquid-input w-full rounded-full py-2.5 pr-9 pl-10 text-sm text-white placeholder:text-white/45 focus:outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        aria-label={t("songs.clearSearchAria")}
                        className="absolute top-1/2 right-3.5 -translate-y-1/2 text-white/60 hover:text-white cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowFilters((v) => !v)}
                    className={`inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold transition active:scale-95 cursor-pointer ${
                      showFilters || activeFilterCount > 0
                        ? "liquid-pill-active"
                        : "liquid-pill text-white/90"
                    }`}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
                    <span>{t("songs.filterButton")}</span>
                    {activeFilterCount > 0 && (
                      <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                        {activeFilterCount}
                      </span>
                    )}
                  </button>

                  <div className="liquid-pill inline-flex h-10 items-center rounded-full p-1">
                    <button
                      type="button"
                      onClick={() => setViewMode("date")}
                      className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition cursor-pointer ${
                        viewMode === "date"
                          ? "liquid-pill-active"
                          : "text-white/75 hover:text-white"
                      }`}
                    >
                      <List className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">
                        {t("songs.viewDateList")}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("gallery")}
                      className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition cursor-pointer ${
                        viewMode === "gallery"
                          ? "liquid-pill-active"
                          : "text-white/75 hover:text-white"
                      }`}
                    >
                      <LayoutGrid className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">
                        {t("songs.viewGallery")}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Period filter bar + active tag chip */}
                <div className="space-y-2">
                  <PeriodFilterBar
                    value={periodFilter}
                    currentMonth={currentMonth}
                    availableMonths={availableMonths}
                    todayIso={todayIso}
                    onChange={setPeriodFilter}
                  />

                  {selectedTag && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedTag(null)}
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-rose-500/25 px-3 py-1 text-xs font-semibold text-rose-200 ring-1 ring-rose-400/40 cursor-pointer"
                      >
                        #{selectedTag}
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>

                {showFilters && (
                  <div className="liquid-glass space-y-3 rounded-[24px] p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-semibold text-white/65">
                        {t("songs.ratingFilterLabel")}
                      </span>
                      {[
                        { label: t("common.all"), value: 0 },
                        { label: "★3+", value: 3 },
                        { label: "★4+", value: 4 },
                        { label: "★5", value: 5 },
                      ].map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setMinRating(opt.value)}
                          className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                            minRating === opt.value
                              ? "liquid-pill-active"
                              : "bg-white/10 text-white/80 hover:bg-white/18"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    {allTags.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-white/65">
                          {t("songs.tagFilterLabel")}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedTag(null)}
                          className={`rounded-full px-3 py-0.5 text-xs font-semibold transition cursor-pointer ${
                            selectedTag === null
                              ? "liquid-pill-active"
                              : "bg-white/10 text-white/80 hover:bg-white/18"
                          }`}
                        >
                          {t("common.all")}
                        </button>
                        {allTags.map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() =>
                              setSelectedTag((prev) =>
                                prev === tag ? null : tag
                              )
                            }
                            className={`rounded-full px-3 py-0.5 text-xs font-semibold transition cursor-pointer ${
                              selectedTag === tag
                                ? "liquid-pill-active"
                                : "bg-white/10 text-white/80 hover:bg-white/18"
                            }`}
                          >
                            #{tag}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* Library Songs */}
              {filteredSongs.length === 0 ? (
                <div className="liquid-glass flex flex-col items-center justify-center rounded-[28px] py-14 text-center">
                  <Disc3 className="h-11 w-11 text-white/40" />
                  <p className="mt-3 text-sm font-medium text-white/80">
                    {t("songs.noMatchingSongs")}
                  </p>
                  {(searchQuery || minRating > 0 || selectedTag) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setMinRating(0);
                        setSelectedTag(null);
                      }}
                      className="liquid-pill mt-3.5 rounded-full px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      {t("songs.resetFilters")}
                    </button>
                  )}
                </div>
              ) : viewMode === "date" ? (
                <div className="space-y-5">
                  {groupedByDate.map(([date, daySongs]) => (
                    <section key={date}>
                      <div className="mb-2 flex items-center justify-between px-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSpotlightDate(date);
                            setActiveSection("day");
                          }}
                          className="group flex items-center gap-2 text-left cursor-pointer"
                          title={t("songs.openDaySpotlightTitle")}
                        >
                          <h3 className="text-sm font-bold text-white/95 transition group-hover:text-rose-200 sm:text-base">
                            {formatDayHeading(date)}
                          </h3>
                          <span className="rounded-full bg-white/12 px-2 py-0.5 text-[11px] font-semibold text-white/75 ring-1 ring-white/15 tabular-nums">
                            {t("common.songsUnit", { count: daySongs.length })}
                          </span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                        {daySongs.map((song, idx) => (
                          <SongCard
                            key={song.id}
                            song={song}
                            viewMode="date"
                            indexInDay={idx}
                            repeatCount={trackCountMap.get(getSongTrackKey(song))}
                            isCurrentlyPlaying={
                              playingSongId === song.id && isAudioPlaying
                            }
                            onSelect={handleSelectOwnSong}
                            onQuickPlay={handleQuickPlay}
                          />
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              ) : (
                <div className="liquid-glass rounded-[28px] p-4 sm:p-6">
                  <div className="grid grid-cols-2 gap-x-3.5 gap-y-5 sm:grid-cols-3 md:grid-cols-4">
                    {galleryTracks.map((group) => (
                      <SongCard
                        key={group.key}
                        song={group.representative}
                        viewMode="gallery"
                        repeatCount={group.count}
                        isCurrentlyPlaying={
                          group.logs.some((l) => l.id === playingSongId) &&
                          isAudioPlaying
                        }
                        onSelect={handleSelectOwnSong}
                        onQuickPlay={handleQuickPlay}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ------------------------------------------------------------
              VIEW 2.5: 「ふれんず」 (Friends Feed, Recommendations, Sync)
             ------------------------------------------------------------ */}
          {activeSection === "friends" && !readOnly && (
            <FriendsView
              mode={mode}
              isSupabaseReady={isSupabaseReady}
              currentProfile={activeProfile}
              mySongs={songs}
              todayIso={todayIso}
              playingSongId={playingSongId}
              isAudioPlaying={isAudioPlaying}
              isSongDetailOpen={Boolean(activeSelectedSong)}
              onPlayExternalSong={handlePlayExternalSong}
              onSelectFriendSong={handleSelectFriendSong}
              onRegisterReactionHandler={handleRegisterFriendReactionHandler}
              onQuickAddSong={handleQuickAddRecommended}
              onShowToast={showToast}
              onBadgeCountChange={setFriendsBadgeCount}
              onQuizDataChange={handleFriendsQuizDataChange}
              initialOpenGifts={openGiftsOnFriendsMount}
              onInitialOpenGiftsHandled={() =>
                setOpenGiftsOnFriendsMount(false)
              }
            />
          )}

          {/* ------------------------------------------------------------
              VIEW 3: 「お気に入り」 (★4-5 Record Shelf + Medley Playback)
             ------------------------------------------------------------ */}
          {activeSection === "favorites" && (
            <FavoritesView
              songs={songs}
              playingSongId={playingSongId}
              isAudioPlaying={isAudioPlaying}
              onSelectSong={handleSelectOwnSong}
              onQuickPlay={handleQuickPlay}
              onTogglePlay={() => setIsAudioPlaying((p) => !p)}
              onStartDigestPlay={(list) => {
                if (list.length > 0) {
                  setExternalPlayingSong(list[0]);
                  setExternalQueue(list);
                  setPlayingSongId(list[0].id);
                  setIsAudioPlaying(true);
                }
              }}
            />
          )}

          {/* ------------------------------------------------------------
              VIEW 4: 「あしあと」 (Stats, Rankings, Rediscovery, Excel)
             ------------------------------------------------------------ */}
          {activeSection === "insights" && (
            <InsightsView
              songs={songs}
              monthSongs={monthSongs}
              periodFilter={periodFilter}
              currentMonth={currentMonth}
              availableMonths={availableMonths}
              monthLabel={periodLabel}
              todayIso={todayIso}
              playingSongId={playingSongId}
              isAudioPlaying={isAudioPlaying}
              readOnly={readOnly}
              onChangePeriod={setPeriodFilter}
              onSelectSong={handleSelectOwnSong}
              onQuickPlay={handleQuickPlay}
              onPlayExternalSong={handlePlayExternalSong}
              onQuickAddSong={handleQuickAddRecommended}
              onOpenMonthlyCard={() =>
                setShareCard({
                  payload: {
                    mode: "month",
                    songs: monthSongs,
                    title: periodExplicitLabel,
                    dateLabel: periodDateStamp,
                    username: activeProfile.username,
                  },
                  sharePath: `/u/${activeProfile.username}`,
                })
              }
              onSelectTagFilter={(tag) => {
                setSelectedTag(tag);
                setActiveSection("library");
              }}
              onTriggerExcelImport={() => fileInputRef.current?.click()}
              onExportExcel={() => exportSongsToExcel(songs)}
            />
          )}
        </div>
      </main>

      {/* ================================================================
          MOBILE BOTTOM FLOATING LIQUID GLASS DOCK (< lg)
         ================================================================ */}
      <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-40 mx-auto max-w-md px-3 lg:hidden">
        <nav
          aria-label={t("nav.mobileAria")}
          className={`liquid-glass-strong grid rounded-full p-1 ${
            navItems.length === 5 ? "grid-cols-5" : "grid-cols-4"
          }`}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            const showDot = item.id === "friends" && friendsBadgeCount > 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNavSection(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[10px] font-bold transition active:scale-95 cursor-pointer ${
                  active
                    ? "liquid-pill-active"
                    : "text-white/70 hover:text-white"
                }`}
              >
                <span className="relative">
                  <Icon className="h-4 w-4" />
                  {showDot && (
                    <span className="absolute -top-1 -right-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-zinc-900" />
                  )}
                </span>
                <span className="truncate">{item.mobileLabel}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* ================================================================
          QUIZ FLOATING ACTION BUTTON
          - "day": Show today's title quiz only while unanswered (& playable)
          - "insights": Always show today's title quiz (with done checkmark)
          - "friends": Always show today's who-listened quiz (with done checkmark)
          - Mobile (< lg): Bottom-left mirroring the "+" FAB
          - PC (lg+): Right-aligned stacked neatly above the "+" FAB
         ================================================================ */}
      {(() => {
        const isTitleQuizDoneToday = Boolean(
          dailyQuizHistory[makeDailyQuizKey("title", todayIso)]
        );
        const showOnDay =
          activeSection === "day" &&
          !readOnly &&
          !isTitleQuizDoneToday &&
          playableTitleSongCount >= 4;
        const showOnInsights = activeSection === "insights";
        const showOnFriends = activeSection === "friends" && !readOnly;

        if (!showOnDay && !showOnInsights && !showOnFriends) {
          return null;
        }

        const fabMode: QuizMode = showOnFriends ? "who" : "title";
        const isTodayDone = Boolean(
          dailyQuizHistory[makeDailyQuizKey(fabMode, todayIso)]
        );
        const positionClassName = playingSong
          ? readOnly
            ? "bottom-[calc(env(safe-area-inset-bottom)+142px)] lg:bottom-22"
            : "bottom-[calc(env(safe-area-inset-bottom)+142px)] lg:bottom-[158px]"
          : readOnly
            ? "bottom-[calc(env(safe-area-inset-bottom)+78px)] lg:bottom-6"
            : "bottom-[calc(env(safe-area-inset-bottom)+78px)] lg:bottom-[94px]";

        return (
          <ThemedQuizFab
            themeId={theme.id}
            mode={fabMode}
            label={
              fabMode === "who"
                ? t("quiz.fabWhoQuiz")
                : t("quiz.fabTitleQuiz")
            }
            badgeText={t("quiz.fabMiniBadge")}
            ariaLabel={
              fabMode === "who"
                ? t("quiz.fabWhoAria")
                : t("quiz.fabTitleAria")
            }
            titleText={
              fabMode === "who"
                ? t("quiz.whoModeName")
                : t("quiz.titleModeName")
            }
            isDone={isTodayDone}
            positionClassName={positionClassName}
            onClick={() => openQuizModal(fabMode)}
          />
        );
      })()}

      {/* ================================================================
          UNIFIED FLOATING ACTION BUTTON (Above Mobile Dock / Bottom-Right PC)
         ================================================================ */}
      {!readOnly && (
        <button
          type="button"
          onClick={openRecordModal}
          aria-label={t("nav.recordSong")}
          title={t("nav.recordNewSong")}
          className={`liquid-cta fixed right-4 z-40 flex h-13 w-13 items-center justify-center rounded-full text-white shadow-[0_14px_34px_-6px_rgba(244,63,94,0.65)] transition-all duration-300 cursor-pointer lg:right-6 lg:w-auto lg:gap-2 lg:px-5 ${
            playingSong
              ? "bottom-[calc(env(safe-area-inset-bottom)+142px)] lg:bottom-22"
              : "bottom-[calc(env(safe-area-inset-bottom)+78px)] lg:bottom-6"
          }`}
        >
          <Plus className="h-6 w-6 stroke-[2.5] lg:h-5 lg:w-5" />
          <span className="hidden text-sm font-bold lg:inline">
            {t("nav.recordSong")}
          </span>
        </button>
      )}

      {/* Persistent unified audio element for all previews across the app */}
      <audio ref={unifiedAudioRef} preload="none" />

      {/* Floating Apple Music-style Liquid Glass Mini-Player */}
      <FloatingMiniPlayer
        song={playingSong}
        isPlaying={isAudioPlaying}
        progress={audioPlayer.progress}
        hasPrev={playingIndex > 0}
        hasNext={playingIndex >= 0 && playingIndex < playableQueue.length - 1}
        canOpenDetail={canOpenPlayingDetail}
        onTogglePlay={() => setIsAudioPlaying((p) => !p)}
        onPrev={handlePrevTrack}
        onNext={handleNextTrack}
        onOpenDetail={(song) => {
          if (songs.some((s) => s.id === song.id) || isDiscoverSong(song)) {
            handleSelectOwnSong(song);
          } else if (isFriendSongLog(song)) {
            handleSelectFriendSong(song);
          }
        }}
        onClose={() => {
          setIsAudioPlaying(false);
          setPlayingSongId(null);
          setExternalPlayingSong(null);
          setExternalQueue([]);
        }}
      />

      {/* Modals */}
      <SongDetailModal
        song={activeSelectedSong}
        variant={activeSelectedDiscoverSong ? "discover" : "full"}
        readOnly={isDetailReadOnly}
        author={activeSelectedFriendSong?.author ?? null}
        groupSongs={
          selectedFriendGroup.length > 1 ? selectedFriendGroup : undefined
        }
        onSelectGroupSong={(nextSong) => setSelectedSong(nextSong)}
        historySongs={
          selectedOwnHistory.length > 1 ? selectedOwnHistory : undefined
        }
        onSelectHistorySong={(nextSong) => setSelectedSong(nextSong)}
        isAlreadyLoggedToday={isSelectedAlreadyLoggedToday}
        reaction={
          activeSelectedFriendSong
            ? (() => {
                const entry = activeSelectedFriendSong.reactions.find(
                  (r) => r.emoji === "🎧"
                );
                return {
                  count: entry?.count ?? 0,
                  reactedByMe: entry?.reactedByMe ?? false,
                };
              })()
            : null
        }
        onToggleReaction={
          activeSelectedFriendSong ? handleToggleDetailReaction : undefined
        }
        onAddToMyLog={
          activeSelectedFriendSong
            ? async (song) => {
                const sourceName =
                  activeSelectedFriendSong.author.display_name ||
                  activeSelectedFriendSong.author.username;
                await handleQuickAddRecommended({
                  listened_date: todayIso,
                  title: song.title,
                  artist: song.artist,
                  artwork_url: song.artwork_url,
                  preview_url: song.preview_url,
                  external_url: song.external_url,
                  rating: null,
                  tags: song.tags?.slice(0, 3) ?? [],
                  memo: t("friends.fromFriendMemo", { name: sourceName }),
                  bpm: null,
                  musical_key: null,
                  is_public: true,
                });
              }
            : activeSelectedDiscoverSong && !readOnly
              ? async (song) => {
                  await handleQuickAddRecommended({
                    listened_date: todayIso,
                    title: song.title,
                    artist: song.artist,
                    artwork_url: song.artwork_url,
                    preview_url: song.preview_url,
                    external_url: song.external_url,
                    rating: null,
                    tags: song.tags ?? [],
                    memo: null,
                    bpm: null,
                    musical_key: null,
                    is_public: true,
                  });
                }
              : undefined
        }
        isCurrentTrack={
          Boolean(activeSelectedSong) && playingSongId === activeSelectedSong?.id
        }
        isAudioPlaying={isAudioPlaying}
        audioCurrentTime={audioPlayer.currentTime}
        audioDuration={audioPlayer.duration}
        audioIsMuted={audioPlayer.isMuted}
        audioError={audioPlayer.error}
        onPlaySong={(song) => {
          if (isFriendSongLog(song)) {
            handlePlayExternalSong(song);
          } else {
            handleQuickPlay(song);
          }
        }}
        onSeekAudio={audioPlayer.seek}
        onToggleMute={audioPlayer.toggleMute}
        onClose={() => {
          setSelectedSong(null);
          setSelectedFriendGroup([]);
        }}
        onEdit={(song) => {
          setSelectedSong(null);
          setSelectedFriendGroup([]);
          setEditingSong(song);
          setIsFormOpen(true);
        }}
        onDelete={handleDeleteSong}
        onQuickEnrich={handleQuickEnrich}
        onOpenShareCard={
          activeSelectedFriendSong
            ? undefined
            : (song) => {
                setSelectedSong(null);
                setSelectedFriendGroup([]);
                setShareCard({
                  payload: {
                    mode: "single",
                    songs: [song],
                    title: song.title,
                    subtitle: song.artist ?? undefined,
                    dateLabel: song.listened_date,
                    username: activeProfile.username,
                  },
                  sharePath: `/share/${song.id}`,
                });
              }
        }
      />

      <LiquidCalendarModal
        isOpen={isCalendarOpen}
        selectedDate={activeSpotlightDate}
        todayIso={todayIso}
        songCountByDate={songCountByDate}
        onSelectDate={(iso) => setSpotlightDate(iso)}
        onClose={() => setIsCalendarOpen(false)}
      />

      <AccountMenuModal
        isOpen={isAccountMenuOpen}
        mode={mode}
        profile={activeProfile}
        isAnonymous={isAnonymous}
        songCount={songs.length}
        onClose={() => setIsAccountMenuOpen(false)}
        onOpenShareHub={() => setIsShareHubOpen(true)}
        onOpenFavoritePicker={() => setIsFavoritePickerOpen(true)}
        onToggleFavoriteAvatar={handleToggleFavoriteAvatar}
        onProfileUpdated={(updated) => {
          setCurrentProfile(updated);
          persistLocalProfile(updated);
          showToast(t("songs.toastProfileUpdated"));
          if (mode === "supabase") {
            router.refresh();
          }
        }}
        onAccountLinked={() => {
          router.refresh();
        }}
        onSignOut={handleSignOut}
      />

      <FavoriteSongPickerModal
        isOpen={isFavoritePickerOpen}
        currentFavorite={activeProfile.favorite_song ?? null}
        mySongs={songs}
        onClose={() => setIsFavoritePickerOpen(false)}
        onSave={handleSaveFavoriteSong}
      />

      <ThemeStudioModal
        open={isThemeStudioOpen}
        onClose={() => setIsThemeStudioOpen(false)}
      />

      <ShareHubModal
        isOpen={isShareHubOpen}
        songs={songs}
        monthSongs={monthSongs}
        selectedMonth={
          periodFilter.mode === "all"
            ? "all"
            : periodFilter.mode === "thisMonth"
            ? currentMonth
            : periodDateStamp
        }
        monthLabel={periodExplicitLabel}
        profile={activeProfile}
        onClose={() => setIsShareHubOpen(false)}
        onOpenCardStudio={(payload, sharePath) =>
          setShareCard({ payload, sharePath })
        }
      />

      <ShareCardModal
        payload={shareCard?.payload ?? null}
        sharePath={shareCard?.sharePath}
        onClose={() => setShareCard(null)}
      />

      <MusicQuizModal
        isOpen={quizModalMode !== null}
        mode={quizModalMode ?? "title"}
        todayIso={todayIso}
        mySongs={songs}
        currentProfile={activeProfile}
        friends={friendsQuizData.friends}
        friendSongs={friendsQuizData.friendSongs}
        history={dailyQuizHistory}
        onSaveAnswer={handleSaveDailyQuizAnswer}
        onClose={() => setQuizModalMode(null)}
      />

      {!readOnly && (
        <SongFormModal
          isOpen={isFormOpen}
          editingSong={editingSong}
          existingSongs={songs}
          defaultDate={defaultFormDate}
          onClose={() => {
            setIsFormOpen(false);
            setEditingSong(null);
          }}
          onSwitchToEdit={(existing) => setEditingSong(existing)}
          onSubmit={handleSaveSong}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`liquid-glass-strong fixed left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full px-5 py-3 text-sm font-semibold text-white ${
            playingSong ? "bottom-36 lg:bottom-22" : "bottom-20 lg:bottom-6"
          }`}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
