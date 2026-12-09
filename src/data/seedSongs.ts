import { Profile, SongLog } from "@/types/song";

export const DEMO_PROFILE: Profile = {
  id: "demo-user",
  username: "music-lover",
  display_name: "新しく聞いた曲☆",
  is_public: true,
  created_at: "2026-12-03T00:00:00.000Z",
};

interface SeedEntry {
  id: string;
  listened_date: string;
  title: string;
  artist?: string;
  tags?: string[];
  rating?: number | null;
  memo?: string | null;
}

/**
 * 「新しく聞いた曲☆.xlsx」の全29曲（2026-12-03 〜 2026-12-08）
 */
const RAW_SEED_ENTRIES: SeedEntry[] = [
  // 2026-12-03 (6曲)
  { id: "seed-20261203-1", listened_date: "2026-12-03", title: "劇薬中毒" },
  { id: "seed-20261203-2", listened_date: "2026-12-03", title: "ソラニン" },
  { id: "seed-20261203-3", listened_date: "2026-12-03", title: "G4L" },
  { id: "seed-20261203-4", listened_date: "2026-12-03", title: "金木犀" },
  { id: "seed-20261203-5", listened_date: "2026-12-03", title: "POPPIN'" },
  { id: "seed-20261203-6", listened_date: "2026-12-03", title: "ぼくらの" },

  // 2026-12-04 (5曲)
  { id: "seed-20261204-1", listened_date: "2026-12-04", title: "RAISE INSIGHT" },
  { id: "seed-20261204-2", listened_date: "2026-12-04", title: "憂、燦々" },
  { id: "seed-20261204-3", listened_date: "2026-12-04", title: '"1999"' },
  { id: "seed-20261204-4", listened_date: "2026-12-04", title: "Week End" },
  { id: "seed-20261204-5", listened_date: "2026-12-04", title: "らしさ" },

  // 2026-12-05 (6曲)
  { id: "seed-20261205-1", listened_date: "2026-12-05", title: "青春の一瞬" },
  { id: "seed-20261205-2", listened_date: "2026-12-05", title: "ガーデン" },
  { id: "seed-20261205-3", listened_date: "2026-12-05", title: "Forever Never Forever" },
  { id: "seed-20261205-4", listened_date: "2026-12-05", title: "Problem" },
  { id: "seed-20261205-5", listened_date: "2026-12-05", title: "錠剤" },
  { id: "seed-20261205-6", listened_date: "2026-12-05", title: "Rather Be" },

  // 2026-12-06 (6曲)
  { id: "seed-20261206-1", listened_date: "2026-12-06", title: "キケンナアソビ" },
  { id: "seed-20261206-2", listened_date: "2026-12-06", title: "栞" },
  { id: "seed-20261206-3", listened_date: "2026-12-06", title: "はりーはりーらぶっ" },
  { id: "seed-20261206-4", listened_date: "2026-12-06", title: "Photograph" },
  { id: "seed-20261206-5", listened_date: "2026-12-06", title: "告白" },
  { id: "seed-20261206-6", listened_date: "2026-12-06", title: "イト" },

  // 2026-12-07 (5曲)
  { id: "seed-20261207-1", listened_date: "2026-12-07", title: "Inevitable" },
  { id: "seed-20261207-2", listened_date: "2026-12-07", title: "Ciao Adios" },
  { id: "seed-20261207-3", listened_date: "2026-12-07", title: "8.32" },
  { id: "seed-20261207-4", listened_date: "2026-12-07", title: "Dreaming Parade" },
  { id: "seed-20261207-5", listened_date: "2026-12-07", title: "バブリン" },

  // 2026-12-08 (1曲)
  { id: "seed-20261208-1", listened_date: "2026-12-08", title: "どうかしてるわ" },
];

export const SEED_SONGS: SongLog[] = RAW_SEED_ENTRIES.map((entry, idx) => ({
  id: entry.id,
  user_id: DEMO_PROFILE.id,
  listened_date: entry.listened_date,
  title: entry.title,
  artist: entry.artist ?? null,
  artwork_url: null,
  preview_url: null,
  external_url: null,
  rating: entry.rating ?? null,
  tags: entry.tags ?? [],
  memo: entry.memo ?? null,
  bpm: null,
  musical_key: null,
  is_public: true,
  created_at: `${entry.listened_date}T12:${String(idx % 60).padStart(2, "0")}:00.000Z`,
}));
