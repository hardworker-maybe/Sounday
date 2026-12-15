export interface FavoriteSong {
  title: string;
  artist: string | null;
  artwork_url: string | null;
  preview_url: string | null;
  external_url: string | null;
  use_as_avatar?: boolean;
}

export interface Profile {
  id: string;
  username: string;
  display_name: string | null;
  is_public: boolean;
  is_anonymous?: boolean;
  last_active_at?: string;
  favorite_song?: FavoriteSong | null;
  created_at: string;
}

export interface SongLog {
  id: string;
  user_id: string;
  listened_date: string; // YYYY-MM-DD
  title: string;
  artist: string | null;
  artwork_url: string | null;
  preview_url: string | null;
  external_url: string | null;
  rating: number | null; // 1 - 5
  tags: string[];
  memo: string | null;
  bpm: number | null;
  musical_key: string | null;
  is_public: boolean;
  created_at: string;
}

export type SongLogInput = Omit<SongLog, "id" | "user_id" | "created_at">;

export interface ITunesTrack {
  trackId: number;
  title: string;
  artist: string;
  collectionName: string;
  artworkUrl: string;
  previewUrl: string | null;
  externalUrl: string | null;
  primaryGenreName: string | null;
  releaseDate: string | null;
  trackTimeMillis: number | null;
}

export type ViewMode = "date" | "gallery";
