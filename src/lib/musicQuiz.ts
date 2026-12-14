import type { Profile, SongLog } from "@/types/song";
import type { FriendSongLog } from "@/types/friends";

export type QuizMode = "title" | "who";

export interface QuizChoice {
  id: string;
  label: string;
  sublabel?: string | null;
  profile?: Profile;
  isCorrect: boolean;
}

export interface QuizQuestion {
  id: string;
  mode: QuizMode;
  dateIso: string;
  song: SongLog;
  author?: Profile;
  otherListeners?: Profile[];
  choices: QuizChoice[];
  correctChoiceId: string;
  startOffsetSec: number;
}

export interface DailyQuizAnswer {
  dateIso: string;
  mode: QuizMode;
  questionId: string;
  selectedChoiceId: string;
  correctChoiceId: string;
  isCorrect: boolean;
  answeredAt: string;
  // Snapshot for viewing today's result cleanly even if song pool changes slightly
  songTitle: string;
  songArtist: string | null;
  songArtworkUrl: string | null;
  songPreviewUrl: string | null;
  songListenedDate: string;
  songRating: number | null;
  songMemo: string | null;
  authorName?: string | null;
  authorUsername?: string | null;
  otherListenerNames?: string[];
  selectedLabel: string;
  correctLabel: string;
}

export interface DailyQuizHistoryMap {
  // keyed by `${mode}:${dateIso}`
  [key: string]: DailyQuizAnswer;
}

const DAILY_QUIZ_STORAGE_PREFIX = "music-log-app:daily-quiz:v1:";

export function normalizeTrackKey(
  title: string,
  artist?: string | null
): string {
  return `${title.trim().toLowerCase()}::${(artist ?? "").trim().toLowerCase()}`;
}

/**
 * Deterministic PRNG (Mulberry32) seeded from string so today's question is stable all day.
 */
function hashString(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createSeededRandom(seedStr: string): () => number {
  let a = hashString(seedStr) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(items: T[], rand: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pickDailyStartOffset(rand: () => number): number {
  // Pick a pleasant spot between 0s and 14s inside the 30s preview
  const raw = rand() * 14;
  return Math.round(raw * 2) / 2;
}

/**
 * Deduplicate songs by (title, artist) while keeping entries that have preview_url.
 * Sorted deterministically by (created_at, id) before seeded selection.
 */
export function getPlayableUniqueSongs(songs: SongLog[]): SongLog[] {
  const seen = new Map<string, SongLog>();
  for (const song of songs) {
    if (!song.preview_url) continue;
    const key = normalizeTrackKey(song.title, song.artist);
    if (!seen.has(key)) {
      seen.set(key, song);
    }
  }
  return Array.from(seen.values()).sort((a, b) =>
    `${a.listened_date}:${a.id}`.localeCompare(`${b.listened_date}:${b.id}`)
  );
}

/**
 * Build today's single 4-choice "Guess the Song Title" question.
 */
export function buildDailyTitleQuestion(
  songs: SongLog[],
  dateIso: string,
  userId: string
): QuizQuestion | null {
  const pool = getPlayableUniqueSongs(songs);
  if (pool.length < 4) return null;

  const rand = createSeededRandom(`title::${dateIso}::${userId}`);
  const target = pool[Math.floor(rand() * pool.length)];
  const targetKey = normalizeTrackKey(target.title, target.artist);
  const others = pool.filter(
    (s) => normalizeTrackKey(s.title, s.artist) !== targetKey
  );

  // Include up to 1 track by the same artist if available for a fun challenge
  const sameArtist = target.artist
    ? seededShuffle(
        others.filter(
          (s) =>
            s.artist &&
            s.artist.trim().toLowerCase() === target.artist!.trim().toLowerCase()
        ),
        rand
      )
    : [];
  const diffArtist = seededShuffle(
    others.filter(
      (s) =>
        !target.artist ||
        !s.artist ||
        s.artist.trim().toLowerCase() !== target.artist.trim().toLowerCase()
    ),
    rand
  );

  const distractors: SongLog[] = [];
  if (sameArtist.length > 0) {
    distractors.push(sameArtist[0]);
  }
  for (const candidate of [...diffArtist, ...sameArtist.slice(1)]) {
    if (distractors.length >= 3) break;
    distractors.push(candidate);
  }

  const choices: QuizChoice[] = seededShuffle(
    [
      {
        id: target.id,
        label: target.title,
        sublabel: target.artist,
        isCorrect: true,
      },
      ...distractors.map((d) => ({
        id: d.id,
        label: d.title,
        sublabel: d.artist,
        isCorrect: false,
      })),
    ],
    rand
  );

  return {
    id: `daily-title-${dateIso}-${target.id}`,
    mode: "title",
    dateIso,
    song: target,
    choices,
    correctChoiceId: target.id,
    startOffsetSec: pickDailyStartOffset(rand),
  };
}

interface OwnedSongEntry {
  song: SongLog;
  owner: Profile;
  trackKey: string;
}

function collectWhoEntries(
  currentProfile: Profile,
  mySongs: SongLog[],
  friends: Profile[],
  friendSongs: FriendSongLog[]
): {
  participants: Profile[];
  entries: OwnedSongEntry[];
  ownersByTrack: Map<string, Set<string>>;
} {
  const participantMap = new Map<string, Profile>();
  participantMap.set(currentProfile.id, currentProfile);
  for (const f of friends) {
    participantMap.set(f.id, f);
  }
  for (const fs of friendSongs) {
    if (fs.author) {
      participantMap.set(fs.author.id, fs.author);
    }
  }

  const rawEntries: OwnedSongEntry[] = [];
  const seenOwnerTrack = new Set<string>();

  const pushEntry = (song: SongLog, owner: Profile) => {
    const trackKey = normalizeTrackKey(song.title, song.artist);
    const pairKey = `${owner.id}::${trackKey}`;
    if (seenOwnerTrack.has(pairKey)) return;
    seenOwnerTrack.add(pairKey);
    rawEntries.push({ song, owner, trackKey });
  };

  for (const s of mySongs) {
    pushEntry(s, currentProfile);
  }
  for (const fs of friendSongs) {
    pushEntry(fs, fs.author);
  }

  const ownersByTrack = new Map<string, Set<string>>();
  for (const entry of rawEntries) {
    const set = ownersByTrack.get(entry.trackKey) ?? new Set<string>();
    set.add(entry.owner.id);
    ownersByTrack.set(entry.trackKey, set);
  }

  const participants = Array.from(participantMap.values()).sort((a, b) =>
    a.id.localeCompare(b.id)
  );
  rawEntries.sort((a, b) =>
    `${a.owner.id}:${a.song.listened_date}:${a.song.id}`.localeCompare(
      `${b.owner.id}:${b.song.listened_date}:${b.song.id}`
    )
  );

  return { participants, entries: rawEntries, ownersByTrack };
}

/**
 * Build today's single "Who listened to this song?" question.
 */
export function buildDailyWhoQuestion(
  currentProfile: Profile,
  mySongs: SongLog[],
  friends: Profile[],
  friendSongs: FriendSongLog[],
  dateIso: string
): QuizQuestion | null {
  const { participants, entries, ownersByTrack } = collectWhoEntries(
    currentProfile,
    mySongs,
    friends,
    friendSongs
  );

  if (participants.length < 2) return null;

  const validEntries = entries.filter((entry) => {
    const owners = ownersByTrack.get(entry.trackKey);
    if (!owners) return false;
    return participants.some((p) => !owners.has(p.id));
  });

  if (validEntries.length === 0) return null;

  const playableUnique = validEntries.filter(
    (e) =>
      Boolean(e.song.preview_url) &&
      (ownersByTrack.get(e.trackKey)?.size ?? 0) === 1
  );
  const playableShared = validEntries.filter(
    (e) =>
      Boolean(e.song.preview_url) &&
      (ownersByTrack.get(e.trackKey)?.size ?? 0) > 1
  );

  const candidatePool =
    playableUnique.length > 0
      ? playableUnique
      : playableShared.length > 0
        ? playableShared
        : validEntries;

  const rand = createSeededRandom(`who::${dateIso}::${currentProfile.id}`);
  const target = candidatePool[Math.floor(rand() * candidatePool.length)];
  const owners =
    ownersByTrack.get(target.trackKey) ?? new Set([target.owner.id]);

  const distractorProfiles = seededShuffle(
    participants.filter((p) => !owners.has(p.id)),
    rand
  ).slice(0, 3);

  const choices: QuizChoice[] = seededShuffle(
    [
      {
        id: target.owner.id,
        label: target.owner.display_name || target.owner.username,
        sublabel: `@${target.owner.username}`,
        profile: target.owner,
        isCorrect: true,
      },
      ...distractorProfiles.map((p) => ({
        id: p.id,
        label: p.display_name || p.username,
        sublabel: `@${p.username}`,
        profile: p,
        isCorrect: false,
      })),
    ],
    rand
  );

  const otherListeners = participants.filter(
    (p) => owners.has(p.id) && p.id !== target.owner.id
  );

  return {
    id: `daily-who-${dateIso}-${target.song.id}`,
    mode: "who",
    dateIso,
    song: target.song,
    author: target.owner,
    otherListeners: otherListeners.length > 0 ? otherListeners : undefined,
    choices,
    correctChoiceId: target.owner.id,
    startOffsetSec: pickDailyStartOffset(rand),
  };
}

// ============================================================================
// LocalStorage persistence & streak calculation
// ============================================================================

export function makeDailyQuizKey(mode: QuizMode, dateIso: string): string {
  return `${mode}:${dateIso}`;
}

export function loadDailyQuizHistory(userId: string): DailyQuizHistoryMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(
      `${DAILY_QUIZ_STORAGE_PREFIX}${userId}`
    );
    if (!raw) return {};
    const parsed = JSON.parse(raw) as DailyQuizHistoryMap;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveDailyQuizAnswer(
  userId: string,
  answer: DailyQuizAnswer
): DailyQuizHistoryMap {
  const prev = loadDailyQuizHistory(userId);
  const next: DailyQuizHistoryMap = {
    ...prev,
    [makeDailyQuizKey(answer.mode, answer.dateIso)]: answer,
  };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        `${DAILY_QUIZ_STORAGE_PREFIX}${userId}`,
        JSON.stringify(next)
      );
    } catch {
      // ignore quota errors
    }
  }
  return next;
}

function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yyyy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Calculate consecutive daily play streak & total correct count for a given quiz mode.
 */
export function computeDailyQuizStats(
  history: DailyQuizHistoryMap,
  mode: QuizMode,
  todayIso: string
): {
  playStreak: number;
  correctStreak: number;
  totalPlayed: number;
  totalCorrect: number;
} {
  const entries = Object.values(history).filter((a) => a.mode === mode);
  const byDate = new Map<string, DailyQuizAnswer>();
  for (const e of entries) {
    byDate.set(e.dateIso, e);
  }

  const totalPlayed = entries.length;
  const totalCorrect = entries.filter((e) => e.isCorrect).length;

  // Streak starts from today if answered, otherwise from yesterday
  let cursor = byDate.has(todayIso) ? todayIso : shiftIsoDate(todayIso, -1);
  let playStreak = 0;
  while (byDate.has(cursor)) {
    playStreak++;
    cursor = shiftIsoDate(cursor, -1);
  }

  let correctCursor = byDate.has(todayIso)
    ? todayIso
    : shiftIsoDate(todayIso, -1);
  let correctStreak = 0;
  while (byDate.get(correctCursor)?.isCorrect) {
    correctStreak++;
    correctCursor = shiftIsoDate(correctCursor, -1);
  }

  return { playStreak, correctStreak, totalPlayed, totalCorrect };
}
