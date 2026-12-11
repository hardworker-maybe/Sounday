import type { Profile, SongLog } from "@/types/song";
import {
  REACTION_OPTIONS,
  type FriendSongLog,
  type FriendTasteMatch,
  type FriendsOverviewData,
  type ReactionEmoji,
  type SongReactionSummary,
} from "@/types/friends";

function offsetDateIso(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function makeReactions(
  preset: Partial<Record<ReactionEmoji, { count: number; byMe?: boolean }>>
): SongReactionSummary[] {
  return REACTION_OPTIONS.map((opt) => ({
    emoji: opt.emoji,
    count: preset[opt.emoji]?.count ?? 0,
    reactedByMe: preset[opt.emoji]?.byMe ?? false,
  }));
}

export const DEMO_FRIEND_PROFILES: Profile[] = [
  {
    id: "friend-haruka",
    username: "haruka_beats",
    display_name: "はるか",
    is_public: true,
    favorite_song: {
      title: "怪獣の花唄",
      artist: "Vaundy",
      artwork_url: null,
      preview_url: null,
      external_url: null,
      use_as_avatar: true,
    },
    created_at: "2026-10-01T00:00:00Z",
  },
  {
    id: "friend-ren",
    username: "ren_nightdrive",
    display_name: "レン",
    is_public: true,
    favorite_song: {
      title: "NIGHT DANCER",
      artist: "imase",
      artwork_url: null,
      preview_url: null,
      external_url: null,
    },
    created_at: "2026-10-12T00:00:00Z",
  },
  {
    id: "friend-aoi",
    username: "aoi_vinyl",
    display_name: "あおい",
    is_public: true,
    favorite_song: null,
    created_at: "2026-11-02T00:00:00Z",
  },
];

export const DEMO_SEARCHABLE_USERS: Profile[] = [
  {
    id: "candidate-sora",
    username: "sora_chill",
    display_name: "そら",
    is_public: true,
    created_at: "2026-11-15T00:00:00Z",
  },
  {
    id: "candidate-mika",
    username: "mika_jpop",
    display_name: "みか",
    is_public: true,
    created_at: "2026-11-20T00:00:00Z",
  },
];

export function buildDemoFriendsData(currentProfile: Profile): FriendsOverviewData {
  const today = offsetDateIso(0);
  const yesterday = offsetDateIso(1);
  const twoDaysAgo = offsetDateIso(2);
  const [haruka, ren, aoi] = DEMO_FRIEND_PROFILES;

  const friendSongs: FriendSongLog[] = [
    {
      id: "demo-fs-1",
      user_id: haruka.id,
      listened_date: today,
      title: "怪獣の花唄",
      artist: "Vaundy",
      artwork_url: null,
      preview_url: null,
      external_url: null,
      rating: 5,
      tags: ["J-POP", "エモい", "ドライブ"],
      memo: "朝の通学中に聴いたらテンション爆上がりした！サビの開放感が最高。",
      bpm: 150,
      musical_key: "B",
      is_public: true,
      created_at: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
      author: haruka,
      reactions: makeReactions({
        "🎧": { count: 2, byMe: true },
        "🔥": { count: 1 },
      }),
    },
    {
      id: "demo-fs-2",
      user_id: ren.id,
      listened_date: today,
      title: "NIGHT DANCER",
      artist: "imase",
      artwork_url: null,
      preview_url: null,
      external_url: null,
      rating: 4,
      tags: ["シティポップ", "チル", "ドライブ"],
      memo: "夜の街を歩きながら聴くのにちょうどいいグルーヴ感。",
      bpm: 117,
      musical_key: "F#m",
      is_public: true,
      created_at: new Date(Date.now() - 1000 * 60 * 110).toISOString(),
      author: ren,
      reactions: makeReactions({
        "✨": { count: 2 },
        "💖": { count: 1 },
      }),
    },
    {
      id: "demo-fs-3",
      user_id: aoi.id,
      listened_date: yesterday,
      title: "Plastic Love",
      artist: "竹内まりや",
      artwork_url: null,
      preview_url: null,
      external_url: null,
      rating: 5,
      tags: ["シティポップ", "チル", "お気に入り"],
      memo: "何回聴いてもイントロのベースラインで引き込まれる名曲。",
      bpm: 102,
      musical_key: "Am",
      is_public: true,
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 22).toISOString(),
      author: aoi,
      reactions: makeReactions({
        "🔥": { count: 3 },
        "💖": { count: 2, byMe: true },
      }),
    },
    {
      id: "demo-fs-4",
      user_id: haruka.id,
      listened_date: twoDaysAgo,
      title: "アイドル",
      artist: "YOASOBI",
      artwork_url: null,
      preview_url: null,
      external_url: null,
      rating: 5,
      tags: ["J-POP", "アニソン"],
      memo: "転調のジェットコースター感がやっぱりすごい。",
      bpm: 166,
      musical_key: "C#m",
      is_public: true,
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
      author: haruka,
      reactions: makeReactions({ "🎧": { count: 1 } }),
    },
  ];

  return {
    friends: [
      {
        id: "demo-fr-1",
        requester_id: currentProfile.id,
        addressee_id: haruka.id,
        status: "accepted",
        created_at: "2026-11-10T00:00:00Z",
        updated_at: "2026-11-10T00:00:00Z",
        friend: haruka,
      },
      {
        id: "demo-fr-2",
        requester_id: ren.id,
        addressee_id: currentProfile.id,
        status: "accepted",
        created_at: "2026-11-18T00:00:00Z",
        updated_at: "2026-11-18T00:00:00Z",
        friend: ren,
      },
      {
        id: "demo-fr-3",
        requester_id: currentProfile.id,
        addressee_id: aoi.id,
        status: "accepted",
        created_at: "2026-12-01T00:00:00Z",
        updated_at: "2026-12-01T00:00:00Z",
        friend: aoi,
      },
    ],
    incomingRequests: [
      {
        id: "demo-req-in-1",
        requester_id: DEMO_SEARCHABLE_USERS[0].id,
        addressee_id: currentProfile.id,
        status: "pending",
        created_at: new Date(Date.now() - 1000 * 60 * 40).toISOString(),
        updated_at: new Date(Date.now() - 1000 * 60 * 40).toISOString(),
        friend: DEMO_SEARCHABLE_USERS[0],
      },
    ],
    outgoingRequests: [],
    friendSongs,
    receivedRecommendations: [
      {
        id: "demo-rec-1",
        sender_id: haruka.id,
        recipient_id: currentProfile.id,
        title: "踊り子",
        artist: "Vaundy",
        artwork_url: null,
        preview_url: null,
        external_url: null,
        message: "このミニマルなベースライン、絶対好きだと思って送った！夜に聴いてみて🎧",
        is_read: false,
        created_at: new Date(Date.now() - 1000 * 60 * 50).toISOString(),
        sender: haruka,
        recipient: currentProfile,
      },
      {
        id: "demo-rec-2",
        sender_id: ren.id,
        recipient_id: currentProfile.id,
        title: "真夜中のドア / Stay With Me",
        artist: "松原みき",
        artwork_url: null,
        preview_url: null,
        external_url: null,
        message: "シティポップ気分なら外せない1曲！",
        is_read: true,
        created_at: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(),
        sender: ren,
        recipient: currentProfile,
      },
    ],
    sentRecommendations: [],
  };
}

/**
 * Compute music taste match (0-100%) between current user's songs and each friend's songs
 */
export function computeFriendTasteMatches(
  mySongs: SongLog[],
  friendSongs: FriendSongLog[],
  friendIds: string[]
): Map<string, FriendTasteMatch> {
  const myArtists = new Set(
    mySongs
      .map((s) => s.artist?.trim().toLowerCase())
      .filter((v): v is string => Boolean(v))
  );
  const myTitles = new Set(
    mySongs.map((s) => s.title.trim().toLowerCase()).filter(Boolean)
  );
  const myTags = new Set(
    mySongs.flatMap((s) => s.tags.map((t) => t.trim().toLowerCase()))
  );

  const result = new Map<string, FriendTasteMatch>();

  for (const friendId of friendIds) {
    const fSongs = friendSongs.filter((s) => s.user_id === friendId);
    const sharedArtistDisplay = new Map<string, string>();
    const sharedTitleDisplay = new Map<string, string>();
    const sharedTagDisplay = new Map<string, string>();

    const fArtists = new Set<string>();
    const fTags = new Set<string>();

    for (const s of fSongs) {
      if (s.artist) {
        const key = s.artist.trim().toLowerCase();
        fArtists.add(key);
        if (myArtists.has(key)) {
          sharedArtistDisplay.set(key, s.artist.trim());
        }
      }
      const titleKey = s.title.trim().toLowerCase();
      if (myTitles.has(titleKey)) {
        sharedTitleDisplay.set(titleKey, s.title.trim());
      }
      for (const tag of s.tags) {
        const tKey = tag.trim().toLowerCase();
        fTags.add(tKey);
        if (myTags.has(tKey)) {
          sharedTagDisplay.set(tKey, tag.trim());
        }
      }
    }

    const artistUnion = new Set([...myArtists, ...fArtists]).size;
    const tagUnion = new Set([...myTags, ...fTags]).size;

    const artistRatio =
      artistUnion > 0 ? sharedArtistDisplay.size / Math.min(myArtists.size || 1, fArtists.size || 1) : 0;
    const tagRatio =
      tagUnion > 0 ? sharedTagDisplay.size / Math.min(myTags.size || 1, fTags.size || 1) : 0;
    const titleBonus = Math.min(sharedTitleDisplay.size * 12, 24);

    let score = 0;
    if (fSongs.length > 0 && mySongs.length > 0) {
      score = Math.round(
        Math.min(99, 25 + artistRatio * 40 + tagRatio * 28 + titleBonus)
      );
    }

    result.set(friendId, {
      friendId,
      score,
      sharedArtists: Array.from(sharedArtistDisplay.values()).slice(0, 3),
      sharedTitles: Array.from(sharedTitleDisplay.values()).slice(0, 3),
      sharedTags: Array.from(sharedTagDisplay.values()).slice(0, 4),
      totalSongs: fSongs.length,
    });
  }

  return result;
}
