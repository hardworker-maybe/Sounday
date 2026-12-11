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
import { DEMO_PROFILE } from "@/data/seedSongs";
import {
  bulkCreateSongsAction,
  createSongAction,
  deleteSongAction,
  updateSongAction,
} from "@/lib/actions/songs";
import { updateFavoriteSongAction } from "@/lib/actions/friends";
import { createClient } from "@/lib/supabase/client";
import { exportSongsToExcel, parseExcelSongs } from "@/lib/excel";
import { AccountMenuModal, ProfileAvatar } from "./AccountMenuModal";
import { SongCard } from "./SongCard";
import { SongDetailModal } from "./SongDetailModal";
import { SongFormModal } from "./SongFormModal";
import { FloatingMiniPlayer } from "./FloatingMiniPlayer";
import { LiquidCalendarModal } from "./LiquidCalendarModal";
import { InsightsView } from "./InsightsView";
import { FavoritesView } from "./FavoritesView";
import { FriendsView } from "@/components/friends/FriendsView";
import { FavoriteSongPickerModal } from "@/components/friends/FavoriteSongPickerModal";
import { ShareCardModal } from "@/components/share/ShareCardModal";
import { ShareHubModal } from "@/components/share/ShareHubModal";
import { ThemeStudioModal } from "@/components/theme/ThemeStudioModal";
import { useTheme } from "@/components/theme/ThemeProvider";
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

function formatJapaneseDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(y, m - 1, d);
  const weekdays = ["日", "月", "火", "水", "木", "金", "土"];
  return `${m}月${d}日 (${weekdays[date.getDay()]})`;
}

function formatSlashDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(y, m - 1, d);
  const weekdays = ["日", "月", "火", "水", "木", "金", "土"];
  return `${m}/${d}(${weekdays[date.getDay()]})`;
}

function formatMonthLabel(monthKey: string): string {
  if (monthKey === "all") return "全期間";
  const [y, m] = monthKey.split("-");
  return `${y}年${Number(m)}月`;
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
  const { theme } = useTheme();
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
  const [selectedMonth, setSelectedMonth] = useState<string>("2026-12");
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
  const [shareCard, setShareCard] = useState<{
    payload: ShareCardPayload;
    sharePath?: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const activeProfile = currentProfile;
  const todayIso = useMemo(() => getTodayIso(), []);

  useEffect(() => {
    if (profile) {
      setCurrentProfile(profile);
    }
  }, [profile]);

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

  // Previous (older) and Next (newer, including today) dates for < > arrows
  const prevRecordedDate = useMemo(() => {
    const older = allDatesGrouped.find(([d]) => d < activeSpotlightDate);
    return older ? older[0] : null;
  }, [allDatesGrouped, activeSpotlightDate]);

  const nextRecordedDate = useMemo(() => {
    const candidates = new Set<string>(allDatesGrouped.map(([d]) => d));
    candidates.add(todayIso);
    const newer = Array.from(candidates)
      .sort((a, b) => a.localeCompare(b))
      .find((d) => d > activeSpotlightDate);
    return newer ?? null;
  }, [allDatesGrouped, activeSpotlightDate, todayIso]);

  // Available months
  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    for (const s of songs) {
      set.add(s.listened_date.slice(0, 7));
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [songs]);

  useEffect(() => {
    if (
      selectedMonth !== "all" &&
      availableMonths.length > 0 &&
      !availableMonths.includes(selectedMonth)
    ) {
      const nextMonth = availableMonths[0];
      queueMicrotask(() => {
        setSelectedMonth(nextMonth);
      });
    }
  }, [availableMonths, selectedMonth]);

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

  const favoritesCount = useMemo(
    () => songs.filter((s) => (s.rating ?? 0) >= 4).length,
    [songs]
  );

  // Month-filtered songs
  const monthSongs = useMemo(() => {
    if (selectedMonth === "all") return songs;
    return songs.filter((s) => s.listened_date.startsWith(selectedMonth));
  }, [songs, selectedMonth]);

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
        ? songs.filter((s) => (s.rating ?? 0) >= 4)
        : filteredSongs;
    const withPreview = source.filter((s) => Boolean(s.preview_url));
    if (withPreview.length > 0) return withPreview;
    return songs.filter((s) => Boolean(s.preview_url));
  }, [
    activeSection,
    activeSpotlightSongs,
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
      setExternalPlayingSong(null);
      setExternalQueue([]);
      if (playingSongId === song.id) {
        setIsAudioPlaying((prev) => !prev);
      } else {
        setPlayingSongId(song.id);
        setIsAudioPlaying(true);
      }
    },
    [playingSongId]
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
    [playingSongId]
  );

  const handlePrevTrack = useCallback(() => {
    if (playingIndex > 0) {
      const target = playableQueue[playingIndex - 1];
      setPlayingSongId(target.id);
      if (externalPlayingSong) setExternalPlayingSong(target);
      setIsAudioPlaying(true);
    }
  }, [playingIndex, playableQueue, externalPlayingSong]);

  const handleNextTrack = useCallback(() => {
    if (playingIndex >= 0 && playingIndex < playableQueue.length - 1) {
      const target = playableQueue[playingIndex + 1];
      setPlayingSongId(target.id);
      if (externalPlayingSong) setExternalPlayingSong(target);
      setIsAudioPlaying(true);
    }
  }, [playingIndex, playableQueue, externalPlayingSong]);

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

  // CRUD handlers
  const handleSaveSong = async (input: SongLogInput, editingId?: string) => {
    if (mode === "supabase") {
      if (editingId) {
        const res = await updateSongAction(editingId, input);
        if (res.error) throw new Error(res.error);
        if (res.data) {
          setSongs((prev) =>
            prev.map((s) => (s.id === editingId ? res.data! : s))
          );
          showToast("曲の記録を更新しました");
        }
      } else {
        const res = await createSongAction(input);
        if (res.error) throw new Error(res.error);
        if (res.data) {
          setSongs((prev) => [res.data!, ...prev]);
          setSpotlightDate(res.data.listened_date);
          setActiveSection("day");
          showToast(`「${res.data.title}」を記録しました!`);
        }
      }
      return;
    }

    if (editingId) {
      setSongs((prev) =>
        prev.map((s) => (s.id === editingId ? { ...s, ...input } : s))
      );
      showToast("曲の記録を更新しました");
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
      showToast(`「${created.title}」を記録しました!`);
    }
  };

  const handleQuickAddRecommended = async (input: SongLogInput) => {
    if (mode === "supabase") {
      const res = await createSongAction(input);
      if (res.error) {
        showToast(`追加エラー: ${res.error}`);
        return;
      }
      if (res.data) {
        setSongs((prev) => [res.data!, ...prev]);
        showToast(`「${res.data.title}」を今日の記録に追加しました!`);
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
    showToast(`「${created.title}」を今日の記録に追加しました!`);
  };

  const handleDeleteSong = async (id: string) => {
    if (mode === "supabase") {
      const res = await deleteSongAction(id);
      if (res.error) {
        showToast(`削除エラー: ${res.error}`);
        return;
      }
    }
    if (playingSongId === id) {
      setPlayingSongId(null);
      setIsAudioPlaying(false);
    }
    setSongs((prev) => prev.filter((s) => s.id !== id));
    showToast("曲の記録を削除しました");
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
    showToast(`${updatedCount}曲のジャケット・試聴情報を取得しました!`);
  };

  const handleExcelImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = await parseExcelSongs(file);
      if (imported.length === 0) {
        showToast("取り込める曲データが見つかりませんでした");
        return;
      }

      const existingKeys = new Set(
        songs.map((s) => `${s.listened_date}::${s.title.trim().toLowerCase()}`)
      );
      const fresh = imported.filter(
        (item) =>
          !existingKeys.has(
            `${item.listened_date}::${item.title.trim().toLowerCase()}`
          )
      );

      if (fresh.length === 0) {
        showToast("すべての曲はすでに登録済みです");
        return;
      }

      if (mode === "supabase") {
        const res = await bulkCreateSongsAction(fresh);
        if (res.error) {
          showToast(`取り込みに失敗しました: ${res.error}`);
        } else {
          const created = res.data ?? [];
          setSongs((prev) => [...created, ...prev]);
          showToast(`Excelから${created.length}曲を取り込みました!`);
        }
      } else {
        const newLogs: SongLog[] = fresh.map((item, idx) => ({
          ...item,
          id: `excel-${Date.now()}-${idx}`,
          user_id: activeProfile.id,
          created_at: new Date().toISOString(),
        }));
        setSongs((prev) => [...newLogs, ...prev]);
        showToast(`Excelから${newLogs.length}曲を取り込みました!`);
      }
    } catch {
      showToast("Excelファイルの読み込みに失敗しました");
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
      showToast("すべての曲はすでにクラウドに登録済みです");
      setMigrationDismissed(true);
      return;
    }

    setIsMigratingLocal(true);
    try {
      const res = await bulkCreateSongsAction(freshInputs);
      if (res.error) {
        showToast(`引き継ぎに失敗しました: ${res.error}`);
        return;
      }
      const created = res.data ?? [];
      setSongs((prev) => [...created, ...prev]);
      setLocalSavedSongs([]);
      setMigrationDismissed(true);
      showToast(`${sourceLabel}から${created.length}曲をクラウドに引き継ぎました!`);
    } finally {
      setIsMigratingLocal(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = createClient();
    if (!supabase) return;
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
          ? `お気に入りの曲を「${favorite.title}」に設定しました`
          : "お気に入りの曲を未設定にしました"
      );
      return;
    }

    const res = await updateFavoriteSongAction(favorite);
    if (res.error) {
      showToast(`保存に失敗しました: ${res.error}`);
      return;
    }
    setCurrentProfile(updated);
    showToast(
      favorite
        ? `お気に入りの曲を「${favorite.title}」に設定しました`
        : "お気に入りの曲を未設定にしました"
    );
    router.refresh();
  };

  const handleToggleFavoriteAvatar = async (useAsAvatar: boolean) => {
    const fav = activeProfile.favorite_song;
    if (!fav) return;
    await handleSaveFavoriteSong({ ...fav, use_as_avatar: useAsAvatar });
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
      label: "でいず",
      mobileLabel: "でいず",
      icon: CalendarDays,
    },
    {
      id: "library",
      label: "あるばむ",
      mobileLabel: "あるばむ",
      icon: Library,
      badge: songs.length,
    },
    ...(!readOnly
      ? [
          {
            id: "friends" as NavSection,
            label: "ふれんず",
            mobileLabel: "ふれんず",
            icon: Users,
            badge: friendsBadgeCount > 0 ? friendsBadgeCount : undefined,
          },
        ]
      : []),
    {
      id: "favorites",
      label: "おしきょく",
      mobileLabel: "おしきょく",
      icon: Star,
      badge: favoritesCount > 0 ? favoritesCount : undefined,
    },
    {
      id: "insights",
      label: "あしあと",
      mobileLabel: "あしあと",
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
          <Link href="/" className="mb-6 flex items-center gap-2.5 px-1">
            <span className="liquid-cta flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white">
              <Disc3 className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold tracking-tight text-white">
                {readOnly
                  ? activeProfile.display_name || activeProfile.username
                  : "Sounday"}
              </h1>
              <div className="text-[10px] font-medium text-white/50">
                {mode === "supabase"
                  ? isAnonymous
                    ? "Guest Account"
                    : "Cloud Sync"
                  : "Local Studio"}
              </div>
            </div>
          </Link>

          {/* Primary Navigation */}
          <nav aria-label="メインナビゲーション" className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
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
                タグから探す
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
              <span className="truncate">テーマ・フォント</span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full ring-1 ring-white/30"
                style={{ background: theme.previewAccent }}
              />
              <span className="text-[10px] text-white/65">{theme.name}</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsShareHubOpen(true)}
            className="liquid-pill flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold text-white transition active:scale-95 cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5 text-rose-300" />
            シェアスタジオ
          </button>

          {!readOnly && (
            <button
              type="button"
              onClick={() => setIsAccountMenuOpen(true)}
              className="flex w-full items-center gap-2.5 rounded-2xl px-2 py-2 text-left transition hover:bg-white/[0.08] cursor-pointer"
              title="アカウントメニュー"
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
              クラウドにログイン
            </Link>
          )}
        </div>
      </aside>

      {/* ================================================================
          MOBILE SLIM FLOATING HEADER (< lg)
         ================================================================ */}
      <div className="sticky top-[calc(env(safe-area-inset-top)+0.625rem)] z-30 mx-auto max-w-6xl px-3 lg:hidden">
        <header className="liquid-glass-strong flex items-center justify-between gap-2 rounded-full px-3 py-2">
          <Link href="/" className="flex min-w-0 items-center gap-2">
            <span className="liquid-cta flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white">
              <Disc3 className="h-4 w-4" />
            </span>
            <h1 className="whitespace-nowrap text-sm font-bold tracking-tight text-white">
              {readOnly
                ? activeProfile.display_name || activeProfile.username
                : "Sounday"}
            </h1>
          </Link>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsThemeStudioOpen(true)}
              aria-label="テーマ・フォントを変更"
              title={`テーマ・フォント（現在：${theme.name}）`}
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
              title="その日の曲・まとめカード・公開URLを共有"
            >
              <Share2 className="h-3.5 w-3.5 text-rose-300" />
              <span>共有</span>
            </button>

            {!readOnly && (
              <button
                type="button"
                onClick={() => setIsAccountMenuOpen(true)}
                aria-label="アカウントメニュー"
                title="アカウント"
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
                      ローカル保存の記録（{localPendingSongs.length}曲）が見つかりました
                    </p>
                    <p className="mt-0.5 text-xs text-white/65">
                      ジャケット写真・感想・タグを含めてそのままアカウントに引き継げます。
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2 pl-12 sm:pl-0">
                  <button
                    type="button"
                    disabled={isMigratingLocal}
                    onClick={() =>
                      handleMigrateToCloud(localPendingSongs, "ローカル保存")
                    }
                    className="liquid-cta inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white transition active:scale-95 disabled:opacity-60 cursor-pointer"
                  >
                    {isMigratingLocal ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CloudUpload className="h-3.5 w-3.5" />
                    )}
                    {localPendingSongs.length}曲をクラウドに引き継ぐ
                  </button>
                  <button
                    type="button"
                    onClick={() => setMigrationDismissed(true)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white/50 transition hover:bg-white/10 hover:text-white cursor-pointer"
                    aria-label="閉じる"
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
                      aria-label="前の記録日"
                      title={
                        prevRecordedDate
                          ? `${formatJapaneseDate(prevRecordedDate)}へ`
                          : "これより前の記録はありません"
                      }
                      className="liquid-pill flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white transition active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer sm:h-10 sm:w-10"
                    >
                      <ChevronLeft className="h-4.5 w-4.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsCalendarOpen(true)}
                      aria-label="カレンダーから日付を選択"
                      className="liquid-pill group flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-white transition active:scale-[0.98] cursor-pointer sm:flex-none sm:gap-2 sm:px-5 sm:py-2"
                    >
                      <CalendarDays className="h-4 w-4 shrink-0 text-rose-300" />
                      {activeSpotlightDate === todayIso && (
                        <span className="hidden shrink-0 whitespace-nowrap rounded-full bg-rose-500/25 px-2 py-0.5 text-[10px] font-bold tracking-wider text-rose-200 uppercase ring-1 ring-rose-400/35 sm:inline-block">
                          TODAY
                        </span>
                      )}
                      <h2 className="whitespace-nowrap text-[clamp(13px,3.8vw,16px)] font-bold tracking-tight text-white tabular-nums sm:text-lg">
                        {formatSlashDate(activeSpotlightDate)}
                      </h2>
                      <span className="shrink-0 whitespace-nowrap rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-semibold text-white/90 tabular-nums">
                        {activeSpotlightSongs.length}曲
                      </span>
                      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-white/55 transition group-hover:translate-y-0.5 group-hover:text-white" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        nextRecordedDate && setSpotlightDate(nextRecordedDate)
                      }
                      disabled={!nextRecordedDate}
                      aria-label="次の記録日"
                      title={
                        nextRecordedDate
                          ? `${formatJapaneseDate(nextRecordedDate)}へ`
                          : "これより新しい記録はありません"
                      }
                      className="liquid-pill flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white transition active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer sm:h-10 sm:w-10"
                    >
                      <ChevronRight className="h-4.5 w-4.5" />
                    </button>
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
                          ジャケ一括取得 ({missingArtworkCount})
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
                        ? "今日の曲はまだ記録されていません"
                        : `${formatJapaneseDate(activeSpotlightDate)} の記録はありません`}
                    </p>
                    <p className="mt-1 text-xs text-white/55">
                      新しく出会った曲を1曲目から記録しましょう
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      {!readOnly && (
                        <button
                          type="button"
                          onClick={openRecordModal}
                          className="liquid-cta inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          {activeSpotlightDate === todayIso
                            ? "今日の1曲目を記録する"
                            : "この日に曲を記録する"}
                        </button>
                      )}
                      {prevRecordedDate && (
                        <button
                          type="button"
                          onClick={() => setSpotlightDate(prevRecordedDate)}
                          className="liquid-pill inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-xs font-semibold text-white/85 transition active:scale-95 cursor-pointer"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                          直前の記録（{formatJapaneseDate(prevRecordedDate)}）を見る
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
                        onSelect={setSelectedSong}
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
                      placeholder="曲名・アーティスト・メモを検索..."
                      className="liquid-input w-full rounded-full py-2.5 pr-9 pl-10 text-sm text-white placeholder:text-white/45 focus:outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        aria-label="検索をクリア"
                        className="absolute top-1/2 right-3.5 -translate-y-1/2 text-white/60 hover:text-white cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowFilters((v) => !v)}
                    className={`inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition active:scale-95 cursor-pointer ${
                      showFilters || activeFilterCount > 0
                        ? "liquid-pill-active"
                        : "liquid-pill text-white/90"
                    }`}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>絞り込み</span>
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
                      <span className="hidden sm:inline">日付別</span>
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
                      <span className="hidden sm:inline">ギャラリー</span>
                    </button>
                  </div>
                </div>

                {/* Active tag / month quick strip */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedMonth("all")}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                      selectedMonth === "all"
                        ? "liquid-pill-active"
                        : "liquid-pill text-white/80"
                    }`}
                  >
                    全期間
                  </button>
                  {availableMonths.map((month) => (
                    <button
                      key={month}
                      type="button"
                      onClick={() => setSelectedMonth(month)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                        selectedMonth === month
                          ? "liquid-pill-active"
                          : "liquid-pill text-white/80"
                      }`}
                    >
                      {formatMonthLabel(month)}
                    </button>
                  ))}

                  {selectedTag && (
                    <button
                      type="button"
                      onClick={() => setSelectedTag(null)}
                      className="inline-flex items-center gap-1 rounded-full bg-rose-500/25 px-3 py-1 text-xs font-semibold text-rose-200 ring-1 ring-rose-400/40 cursor-pointer"
                    >
                      #{selectedTag}
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>

                {showFilters && (
                  <div className="liquid-glass space-y-3 rounded-[24px] p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-semibold text-white/65">
                        評価:
                      </span>
                      {[
                        { label: "すべて", value: 0 },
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
                          タグ:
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
                          すべて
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
                    条件に一致する曲が見つかりませんでした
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
                      フィルタをリセット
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
                          title="この日を Today ビューで大きく表示"
                        >
                          <h3 className="text-sm font-bold text-white/95 transition group-hover:text-rose-200 sm:text-base">
                            {formatJapaneseDate(date)}
                          </h3>
                          <span className="rounded-full bg-white/12 px-2 py-0.5 text-[11px] font-semibold text-white/75 ring-1 ring-white/15 tabular-nums">
                            {daySongs.length}曲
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
                            isCurrentlyPlaying={
                              playingSongId === song.id && isAudioPlaying
                            }
                            onSelect={setSelectedSong}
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
                    {filteredSongs.map((song) => (
                      <SongCard
                        key={song.id}
                        song={song}
                        viewMode="gallery"
                        isCurrentlyPlaying={
                          playingSongId === song.id && isAudioPlaying
                        }
                        onSelect={setSelectedSong}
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
              onPlayExternalSong={handlePlayExternalSong}
              onQuickAddSong={handleQuickAddRecommended}
              onShowToast={showToast}
              onBadgeCountChange={setFriendsBadgeCount}
            />
          )}

          {/* ------------------------------------------------------------
              VIEW 3: 「お気に入り」 (★4-5 Shelf + Digest Playback)
             ------------------------------------------------------------ */}
          {activeSection === "favorites" && (
            <FavoritesView
              songs={songs}
              playingSongId={playingSongId}
              isAudioPlaying={isAudioPlaying}
              onSelectSong={setSelectedSong}
              onQuickPlay={handleQuickPlay}
              onStartDigestPlay={(list) => {
                if (list.length > 0) {
                  setPlayingSongId(list[0].id);
                  setIsAudioPlaying(true);
                }
              }}
            />
          )}

          {/* ------------------------------------------------------------
              VIEW 4: 「インサイト」 (Stats, Rankings, Rediscovery, Excel)
             ------------------------------------------------------------ */}
          {activeSection === "insights" && (
            <InsightsView
              songs={songs}
              monthSongs={monthSongs}
              selectedMonth={selectedMonth}
              availableMonths={availableMonths}
              monthLabel={formatMonthLabel(selectedMonth)}
              todayIso={todayIso}
              playingSongId={playingSongId}
              isAudioPlaying={isAudioPlaying}
              readOnly={readOnly}
              onSelectMonth={setSelectedMonth}
              onSelectSong={setSelectedSong}
              onQuickPlay={handleQuickPlay}
              onQuickAddSong={handleQuickAddRecommended}
              onOpenMonthlyCard={() =>
                setShareCard({
                  payload: {
                    mode: "month",
                    songs: monthSongs,
                    title: formatMonthLabel(selectedMonth),
                    dateLabel:
                      selectedMonth === "all"
                        ? "ALL TIME"
                        : selectedMonth.replace("-", "."),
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
          aria-label="モバイルナビゲーション"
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
                onClick={() => setActiveSection(item.id)}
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
          UNIFIED FLOATING ACTION BUTTON (Above Mobile Dock / Bottom-Right PC)
         ================================================================ */}
      {!readOnly && (
        <button
          type="button"
          onClick={openRecordModal}
          aria-label="曲を記録"
          title="新しく聴いた曲を記録"
          className={`liquid-cta fixed right-4 z-40 flex h-13 w-13 items-center justify-center rounded-full text-white shadow-[0_14px_34px_-6px_rgba(244,63,94,0.65)] transition-all duration-300 cursor-pointer lg:right-6 lg:w-auto lg:gap-2 lg:px-5 ${
            playingSong
              ? "bottom-[calc(env(safe-area-inset-bottom)+142px)] lg:bottom-22"
              : "bottom-[calc(env(safe-area-inset-bottom)+78px)] lg:bottom-6"
          }`}
        >
          <Plus className="h-6 w-6 stroke-[2.5] lg:h-5 lg:w-5" />
          <span className="hidden text-sm font-bold lg:inline">曲を記録</span>
        </button>
      )}

      {/* Floating Apple Music-style Liquid Glass Mini-Player */}
      <FloatingMiniPlayer
        song={playingSong}
        isPlaying={isAudioPlaying}
        hasPrev={playingIndex > 0}
        hasNext={playingIndex >= 0 && playingIndex < playableQueue.length - 1}
        onTogglePlay={() => setIsAudioPlaying((p) => !p)}
        onPrev={handlePrevTrack}
        onNext={handleNextTrack}
        onOpenDetail={(song) => {
          if (songs.some((s) => s.id === song.id)) {
            setSelectedSong(song);
          }
        }}
        onClose={() => {
          setIsAudioPlaying(false);
          setPlayingSongId(null);
          setExternalPlayingSong(null);
          setExternalQueue([]);
        }}
        onPlayingStateChange={setIsAudioPlaying}
      />

      {/* Modals */}
      <SongDetailModal
        song={selectedSong}
        readOnly={readOnly}
        onClose={() => setSelectedSong(null)}
        onEdit={(song) => {
          setSelectedSong(null);
          setEditingSong(song);
          setIsFormOpen(true);
        }}
        onDelete={handleDeleteSong}
        onQuickEnrich={handleQuickEnrich}
        onOpenShareCard={(song) => {
          setSelectedSong(null);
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
        }}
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
          showToast("プロフィールを更新しました");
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
        selectedMonth={selectedMonth}
        monthLabel={formatMonthLabel(selectedMonth)}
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

      {!readOnly && (
        <SongFormModal
          isOpen={isFormOpen}
          editingSong={editingSong}
          defaultDate={defaultFormDate}
          onClose={() => {
            setIsFormOpen(false);
            setEditingSong(null);
          }}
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
