import type { SongLog, SongLogInput } from "@/types/song";

/**
 * Normalize song title / artist text for consistent track matching.
 */
export function normalizeTrackText(value: string | null | undefined): string {
  if (!value) return "";
  return value.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Deterministic key representing a unique track (title + artist).
 */
export function getSongTrackKey(song: {
  title: string;
  artist?: string | null;
}): string {
  return `${normalizeTrackText(song.title)}::${normalizeTrackText(song.artist)}`;
}

export function isSameSongIdentity(
  a: { title: string; artist?: string | null },
  b: { title: string; artist?: string | null }
): boolean {
  const titleA = normalizeTrackText(a.title);
  const titleB = normalizeTrackText(b.title);
  if (!titleA || !titleB) return false;
  return getSongTrackKey(a) === getSongTrackKey(b);
}

/**
 * Sort songs newest first: listened_date DESC, then created_at DESC.
 */
export function compareSongsByRecency(a: SongLog, b: SongLog): number {
  const dateDiff = b.listened_date.localeCompare(a.listened_date);
  if (dateDiff !== 0) return dateDiff;
  return b.created_at.localeCompare(a.created_at);
}

export interface GroupedSongTrack {
  key: string;
  representative: SongLog;
  logs: SongLog[];
  count: number;
}

/**
 * Group logs by unique track, keeping the most recent log as representative.
 * Groups are ordered by representative recency (newest first).
 */
export function groupSongsByTrack(songs: SongLog[]): GroupedSongTrack[] {
  const sorted = [...songs].sort(compareSongsByRecency);
  const map = new Map<string, GroupedSongTrack>();

  for (const song of sorted) {
    const key = getSongTrackKey(song);
    const existing = map.get(key);
    if (existing) {
      existing.logs.push(song);
      existing.count += 1;
    } else {
      map.set(key, {
        key,
        representative: song,
        logs: [song],
        count: 1,
      });
    }
  }

  return Array.from(map.values());
}

/**
 * Build a map of trackKey -> total number of times recorded.
 */
export function buildTrackCountMap(songs: SongLog[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const song of songs) {
    const key = getSongTrackKey(song);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

/**
 * Find an existing log on the same date for the same track.
 */
export function findSameDayDuplicate(
  songs: SongLog[],
  candidate: Pick<SongLogInput, "listened_date" | "title" | "artist">,
  excludeId?: string
): SongLog | null {
  if (!normalizeTrackText(candidate.title) || !candidate.listened_date) {
    return null;
  }
  const targetKey = getSongTrackKey(candidate);
  return (
    songs.find(
      (s) =>
        s.id !== excludeId &&
        s.listened_date === candidate.listened_date &&
        getSongTrackKey(s) === targetKey
    ) ?? null
  );
}

/**
 * Find all logs for the same track, sorted newest first.
 */
export function findTrackHistory(
  songs: SongLog[],
  target: { title: string; artist?: string | null }
): SongLog[] {
  if (!normalizeTrackText(target.title)) return [];
  const targetKey = getSongTrackKey(target);
  return songs
    .filter((s) => getSongTrackKey(s) === targetKey)
    .sort(compareSongsByRecency);
}

export interface LatestFavoriteEntry {
  song: SongLog;
  count: number;
  logs: SongLog[];
}

/**
 * Deduplicate favorites by track using the LATEST log's rating.
 * - Latest rating === 5 -> fiveStar
 * - Latest rating === 4 -> fourStar
 * - Latest rating <= 3 or null -> excluded
 */
export function getLatestRatedFavorites(songs: SongLog[]): {
  all: LatestFavoriteEntry[];
  fiveStar: LatestFavoriteEntry[];
  fourStar: LatestFavoriteEntry[];
} {
  const groups = groupSongsByTrack(songs);
  const all: LatestFavoriteEntry[] = [];
  const fiveStar: LatestFavoriteEntry[] = [];
  const fourStar: LatestFavoriteEntry[] = [];

  for (const group of groups) {
    const latestRating = group.representative.rating ?? 0;
    if (latestRating < 4) continue;
    const entry: LatestFavoriteEntry = {
      song: group.representative,
      count: group.count,
      logs: group.logs,
    };
    all.push(entry);
    if (latestRating === 5) {
      fiveStar.push(entry);
    } else if (latestRating === 4) {
      fourStar.push(entry);
    }
  }

  all.sort((a, b) => {
    const ratingDiff = (b.song.rating ?? 0) - (a.song.rating ?? 0);
    if (ratingDiff !== 0) return ratingDiff;
    return compareSongsByRecency(a.song, b.song);
  });

  return { all, fiveStar, fourStar };
}
