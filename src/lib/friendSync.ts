import type { Profile, SongLog } from "@/types/song";
import type {
  FriendSongLog,
  FriendSyncEntry,
  FriendSyncType,
  FriendTasteMatch,
} from "@/types/friends";

export function normalizeSyncText(value: string | null | undefined): string {
  if (!value) return "";
  return value.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
}

export function isSameTrack(
  a: { title: string; artist?: string | null },
  b: { title: string; artist?: string | null }
): boolean {
  const titleA = normalizeSyncText(a.title);
  const titleB = normalizeSyncText(b.title);
  if (!titleA || !titleB || titleA !== titleB) return false;

  const artistA = normalizeSyncText(a.artist);
  const artistB = normalizeSyncText(b.artist);
  if (artistA && artistB) {
    return artistA === artistB;
  }
  return true;
}

export function isSameArtist(
  a: { artist?: string | null },
  b: { artist?: string | null }
): boolean {
  const artistA = normalizeSyncText(a.artist);
  const artistB = normalizeSyncText(b.artist);
  return Boolean(artistA && artistB && artistA === artistB);
}

export interface FeedSongSyncInfo {
  type: FriendSyncType;
  myDate: string;
}

/**
 * Find the strongest sync match between a friend's song log and the current user's logs.
 * Priority: same_day_song > song (different day) > same_day_artist
 */
export function findFeedSongSync(
  friendSong: FriendSongLog,
  mySongs: SongLog[]
): FeedSongSyncInfo | null {
  let diffDaySongMatch: SongLog | null = null;
  let sameDayArtistMatch: SongLog | null = null;

  for (const mine of mySongs) {
    if (isSameTrack(mine, friendSong)) {
      if (mine.listened_date === friendSong.listened_date) {
        return { type: "same_day_song", myDate: mine.listened_date };
      }
      if (
        !diffDaySongMatch ||
        mine.listened_date > diffDaySongMatch.listened_date
      ) {
        diffDaySongMatch = mine;
      }
    } else if (
      mine.listened_date === friendSong.listened_date &&
      isSameArtist(mine, friendSong)
    ) {
      sameDayArtistMatch = mine;
    }
  }

  if (diffDaySongMatch) {
    return { type: "song", myDate: diffDaySongMatch.listened_date };
  }
  if (sameDayArtistMatch) {
    return { type: "same_day_artist", myDate: sameDayArtistMatch.listened_date };
  }
  return null;
}

export interface GroupedFeedSong {
  primary: FriendSongLog;
  authors: Profile[];
  songs: FriendSongLog[];
}

/**
 * Group friend songs on the same day that represent the same track
 * so their avatars and names can be shown together as "A & B".
 */
export function groupFeedSongsByTrack(
  songs: FriendSongLog[]
): GroupedFeedSong[] {
  const groups: GroupedFeedSong[] = [];

  for (const song of songs) {
    const existing = groups.find(
      (g) =>
        g.primary.listened_date === song.listened_date &&
        isSameTrack(g.primary, song)
    );
    if (existing) {
      existing.songs.push(song);
      if (!existing.authors.some((a) => a.id === song.author.id)) {
        existing.authors.push(song.author);
      }
    } else {
      groups.push({
        primary: song,
        authors: [song.author],
        songs: [song],
      });
    }
  }

  return groups;
}

const SYNC_TYPE_PRIORITY: Record<FriendSyncType, number> = {
  same_day_song: 0,
  song: 1,
  same_day_artist: 2,
};

function ratingWeight(rating: number | null | undefined): number {
  if (rating === 5) return 1.3;
  if (rating === 4) return 1.15;
  if (rating === 2) return 0.7;
  if (rating === 1) return 0.5;
  return 1.0;
}

function trackRatingAffinity(
  myRating: number | null | undefined,
  friendRating: number | null | undefined
): number {
  if (myRating == null || friendRating == null) return 1.0;
  if (myRating >= 4 && friendRating >= 4) return 1.25;
  const diff = Math.abs(myRating - friendRating);
  if (diff <= 1) return 1.0;
  if (diff === 2) return 0.75;
  return 0.5;
}

function cosineSimilarity(
  vecA: Map<string, number>,
  vecB: Map<string, number>
): number {
  if (vecA.size === 0 || vecB.size === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const [key, valA] of vecA) {
    normA += valA * valA;
    const valB = vecB.get(key);
    if (valB !== undefined) {
      dot += valA * valB;
    }
  }
  for (const valB of vecB.values()) {
    normB += valB * valB;
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function findMatchingMySong(
  friendSong: FriendSongLog,
  mySongs: SongLog[]
): SongLog | null {
  let latest: SongLog | null = null;
  for (const mine of mySongs) {
    if (!isSameTrack(mine, friendSong)) continue;
    if (mine.listened_date === friendSong.listened_date) return mine;
    if (!latest || mine.listened_date > latest.listened_date) {
      latest = mine;
    }
  }
  return latest;
}

/**
 * Compute music sync score (0-100%) and sync history between current user's songs and each friend's songs.
 * Uses rating-weighted cosine similarity for artists & tags, saturating track overlap with rating affinity,
 * same-day miracle bonus, and sample-size confidence damping.
 */
export function computeFriendSyncMatches(
  mySongs: SongLog[],
  friendSongs: FriendSongLog[],
  friendIds: string[]
): Map<string, FriendTasteMatch> {
  const myArtistVec = new Map<string, number>();
  const myTagVec = new Map<string, number>();

  for (const s of mySongs) {
    const w = ratingWeight(s.rating);
    const aKey = normalizeSyncText(s.artist);
    if (aKey) {
      myArtistVec.set(aKey, (myArtistVec.get(aKey) ?? 0) + w);
    }
    for (const tag of s.tags) {
      const tKey = normalizeSyncText(tag);
      if (tKey) {
        myTagVec.set(tKey, (myTagVec.get(tKey) ?? 0) + w);
      }
    }
  }

  const result = new Map<string, FriendTasteMatch>();

  for (const friendId of friendIds) {
    const fSongs = friendSongs.filter((s) => s.user_id === friendId);
    const sharedArtistDisplay = new Map<string, string>();
    const sharedTitleDisplay = new Map<string, string>();
    const sharedTagDisplay = new Map<string, string>();

    const fArtistVec = new Map<string, number>();
    const fTagVec = new Map<string, number>();

    const syncEntriesByKey = new Map<string, FriendSyncEntry>();

    for (const s of fSongs) {
      const w = ratingWeight(s.rating);
      if (s.artist) {
        const key = normalizeSyncText(s.artist);
        if (key) {
          fArtistVec.set(key, (fArtistVec.get(key) ?? 0) + w);
          if (myArtistVec.has(key)) {
            sharedArtistDisplay.set(key, s.artist.trim());
          }
        }
      }

      for (const tag of s.tags) {
        const tKey = normalizeSyncText(tag);
        if (tKey) {
          fTagVec.set(tKey, (fTagVec.get(tKey) ?? 0) + w);
          if (myTagVec.has(tKey)) {
            sharedTagDisplay.set(tKey, tag.trim());
          }
        }
      }

      const syncInfo = findFeedSongSync(s, mySongs);
      if (syncInfo) {
        if (syncInfo.type === "same_day_song" || syncInfo.type === "song") {
          const titleKey = normalizeSyncText(s.title);
          if (titleKey) {
            sharedTitleDisplay.set(titleKey, s.title.trim());
          }
        }

        const dedupeKey =
          syncInfo.type === "same_day_artist"
            ? `artist:${normalizeSyncText(s.artist)}:${s.listened_date}`
            : `song:${normalizeSyncText(s.title)}:${normalizeSyncText(s.artist)}`;

        const candidate: FriendSyncEntry = {
          id: `${friendId}-${dedupeKey}`,
          type: syncInfo.type,
          friendId,
          title: s.title,
          artist: s.artist,
          artwork_url: s.artwork_url,
          preview_url: s.preview_url,
          external_url: s.external_url,
          myDate: syncInfo.myDate,
          friendDate: s.listened_date,
          friendSong: s,
        };

        const prev = syncEntriesByKey.get(dedupeKey);
        if (
          !prev ||
          SYNC_TYPE_PRIORITY[candidate.type] < SYNC_TYPE_PRIORITY[prev.type] ||
          (candidate.type === prev.type &&
            candidate.friendDate > prev.friendDate)
        ) {
          syncEntriesByKey.set(dedupeKey, candidate);
        }
      }
    }

    const syncHistory = Array.from(syncEntriesByKey.values()).sort((a, b) => {
      const prioDiff = SYNC_TYPE_PRIORITY[a.type] - SYNC_TYPE_PRIORITY[b.type];
      if (prioDiff !== 0) return prioDiff;
      return b.friendDate.localeCompare(a.friendDate);
    });

    let sameDaySongCount = 0;
    let sameDayArtistCount = 0;
    let weightedSharedTracks = 0;

    for (const entry of syncHistory) {
      if (entry.type === "same_day_song") {
        sameDaySongCount += 1;
      } else if (entry.type === "same_day_artist") {
        sameDayArtistCount += 1;
      }

      if (entry.type === "same_day_song" || entry.type === "song") {
        const myMatch = findMatchingMySong(entry.friendSong, mySongs);
        weightedSharedTracks += trackRatingAffinity(
          myMatch?.rating,
          entry.friendSong.rating
        );
      }
    }

    const sameDayCount = sameDaySongCount + sameDayArtistCount;

    let score = 0;
    if (fSongs.length > 0 && mySongs.length > 0) {
      const artistSim = cosineSimilarity(myArtistVec, fArtistVec);
      const tagSim = cosineSimilarity(myTagVec, fTagVec);
      const trackRatio =
        weightedSharedTracks > 0
          ? weightedSharedTracks / (weightedSharedTracks + 4)
          : 0;

      const hasBothTags = myTagVec.size > 0 && fTagVec.size > 0;
      const artistWeight = hasBothTags ? 45 : 57;
      const tagWeight = hasBothTags ? 20 : 0;
      const trackWeight = hasBothTags ? 25 : 33;

      const sameDayBonus = Math.min(
        10,
        sameDaySongCount * 3 + sameDayArtistCount * 1.5
      );

      const rawScore =
        artistSim * artistWeight +
        tagSim * tagWeight +
        trackRatio * trackWeight +
        sameDayBonus;

      const minSongs = Math.min(mySongs.length, fSongs.length);
      const confidence = minSongs / (minSongs + 4);
      const damped = rawScore * confidence;

      score = damped > 0 ? Math.max(1, Math.min(100, Math.round(damped))) : 0;
    }

    result.set(friendId, {
      friendId,
      score,
      sharedArtists: Array.from(sharedArtistDisplay.values()).slice(0, 3),
      sharedTitles: Array.from(sharedTitleDisplay.values()).slice(0, 3),
      sharedTags: Array.from(sharedTagDisplay.values()).slice(0, 4),
      totalSongs: fSongs.length,
      sameDayCount,
      syncHistory,
    });
  }

  return result;
}
