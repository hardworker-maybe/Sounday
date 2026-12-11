import type { Profile, SongLog } from "./song";

export type FriendshipStatus = "pending" | "accepted";

export type ReactionEmoji = "🎧" | "🔥" | "✨" | "💖";

export const REACTION_OPTIONS: { emoji: ReactionEmoji; label: string }[] = [
  { emoji: "🎧", label: "聴いたよ" },
];

export interface FriendshipRecord {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: FriendshipStatus;
  created_at: string;
  updated_at: string;
  friend: Profile;
}

export interface SongReactionSummary {
  emoji: ReactionEmoji;
  count: number;
  reactedByMe: boolean;
}

export interface FriendSongLog extends SongLog {
  author: Profile;
  reactions: SongReactionSummary[];
}

export interface FriendRecommendation {
  id: string;
  sender_id: string;
  recipient_id: string;
  title: string;
  artist: string | null;
  artwork_url: string | null;
  preview_url: string | null;
  external_url: string | null;
  message: string | null;
  is_read: boolean;
  created_at: string;
  sender: Profile;
  recipient: Profile;
}

export interface FriendRecommendationInput {
  recipient_id: string;
  title: string;
  artist?: string | null;
  artwork_url?: string | null;
  preview_url?: string | null;
  external_url?: string | null;
  message?: string | null;
}

export type FriendSyncType = "same_day_song" | "song" | "same_day_artist";

export interface FriendSyncEntry {
  id: string;
  type: FriendSyncType;
  friendId: string;
  title: string;
  artist: string | null;
  artwork_url: string | null;
  preview_url: string | null;
  external_url: string | null;
  myDate: string;
  friendDate: string;
  friendSong: FriendSongLog;
}

export interface FriendTasteMatch {
  friendId: string;
  score: number; // 0 - 100
  sharedArtists: string[];
  sharedTitles: string[];
  sharedTags: string[];
  totalSongs: number;
  sameDayCount: number;
  syncHistory: FriendSyncEntry[];
}

export interface FriendsOverviewData {
  friends: FriendshipRecord[];
  incomingRequests: FriendshipRecord[];
  outgoingRequests: FriendshipRecord[];
  friendSongs: FriendSongLog[];
  receivedRecommendations: FriendRecommendation[];
  sentRecommendations: FriendRecommendation[];
  schemaNotReady?: boolean;
}
