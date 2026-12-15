"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getServerI18n } from "@/lib/i18n/server";
import { sendGiftPushNotification } from "@/lib/push";
import type { FavoriteSong, Profile, SongLog } from "@/types/song";
import {
  REACTION_OPTIONS,
  type FriendRecommendation,
  type FriendRecommendationInput,
  type FriendSongLog,
  type FriendshipRecord,
  type FriendsOverviewData,
  type ReactionEmoji,
  type SongReactionSummary,
} from "@/types/friends";

function isMissingTableError(message?: string, code?: string): boolean {
  if (!message && !code) return false;
  if (code === "42P01" || code === "PGRST205") return true;
  const lower = (message ?? "").toLowerCase();
  return (
    lower.includes("does not exist") ||
    lower.includes("could not find the table") ||
    lower.includes("relation")
  );
}

export async function getFriendsOverviewAction(): Promise<{
  data?: FriendsOverviewData;
  error?: string;
}> {
  const supabase = await createClient();
  if (!supabase) {
    return { error: "Supabase is not configured" };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const { t } = await getServerI18n();
    return { error: t("errors.loginRequired") };
  }

  // 1. Fetch recommendations involving current user
  const { data: rawRecs, error: recsErr } = await supabase
    .from("friend_recommendations")
    .select("*")
    .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`)
    .order("created_at", { ascending: false })
    .limit(100);

  if (recsErr && !isMissingTableError(recsErr.message, recsErr.code)) {
    return { error: recsErr.message };
  }
  const recsList = rawRecs ?? [];

  // 2. Fetch personal favorite_friends (with graceful fallback to friendships if 005 isn't applied yet)
  const favoriteMap = new Map<string, string>(); // friend_id -> created_at
  const { data: rawFavorites, error: favErr } = await supabase
    .from("favorite_friends")
    .select("friend_id, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (!favErr) {
    for (const row of rawFavorites ?? []) {
      favoriteMap.set(row.friend_id, row.created_at);
    }
  } else if (isMissingTableError(favErr.message, favErr.code)) {
    // Fallback before 005 migration is run: use accepted friendships + recommendation counterparts
    const { data: rawFriendships } = await supabase
      .from("friendships")
      .select("requester_id, addressee_id, status, created_at")
      .eq("status", "accepted")
      .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);

    for (const row of rawFriendships ?? []) {
      const otherId =
        row.requester_id === user.id ? row.addressee_id : row.requester_id;
      favoriteMap.set(otherId, row.created_at);
    }
    for (const r of recsList) {
      const otherId = r.sender_id === user.id ? r.recipient_id : r.sender_id;
      if (!favoriteMap.has(otherId)) {
        favoriteMap.set(otherId, r.created_at);
      }
    }
  } else {
    return { error: favErr.message };
  }

  // 3. Fetch ALL other members' public song logs (open community feed)
  const { data: rawSongs, error: songsErr } = await supabase
    .from("song_logs")
    .select("*")
    .neq("user_id", user.id)
    .eq("is_public", true)
    .order("listened_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(200);

  if (songsErr) {
    return { error: songsErr.message };
  }

  const songsList = (rawSongs as SongLog[] | null) ?? [];
  const songIds = songsList.map((s) => s.id);

  // Collect all related profile IDs
  const profileIds = new Set<string>([user.id]);
  for (const friendId of favoriteMap.keys()) {
    profileIds.add(friendId);
  }
  for (const r of recsList) {
    profileIds.add(r.sender_id);
    profileIds.add(r.recipient_id);
  }
  for (const s of songsList) {
    profileIds.add(s.user_id);
  }

  // 4. Fetch profiles map
  const { data: profilesData } = await supabase
    .from("profiles")
    .select("*")
    .in("id", Array.from(profileIds));

  const profileMap = new Map<string, Profile>();
  for (const p of (profilesData as Profile[] | null) ?? []) {
    profileMap.set(p.id, p);
  }

  const { t } = await getServerI18n();
  const fallbackProfile = (id: string): Profile => ({
    id,
    username: "user",
    display_name: t("common.friendFallback"),
    is_public: true,
    created_at: new Date().toISOString(),
  });

  // 5. Fetch reactions for feed songs
  const reactionsBySong = new Map<
    string,
    { emoji: ReactionEmoji; user_id: string }[]
  >();

  if (songIds.length > 0) {
    const { data: rawReactions } = await supabase
      .from("song_reactions")
      .select("song_id, emoji, user_id")
      .in("song_id", songIds);

    for (const r of rawReactions ?? []) {
      const list = reactionsBySong.get(r.song_id) ?? [];
      list.push({ emoji: r.emoji as ReactionEmoji, user_id: r.user_id });
      reactionsBySong.set(r.song_id, list);
    }
  }

  const friendSongs: FriendSongLog[] = songsList.map((song) => {
    const songReactions = reactionsBySong.get(song.id) ?? [];
    const summaries: SongReactionSummary[] = REACTION_OPTIONS.map((opt) => {
      const matching = songReactions.filter((r) => r.emoji === opt.emoji);
      return {
        emoji: opt.emoji,
        count: matching.length,
        reactedByMe: matching.some((r) => r.user_id === user.id),
      };
    });

    return {
      ...song,
      author: profileMap.get(song.user_id) ?? fallbackProfile(song.user_id),
      reactions: summaries,
    };
  });

  // 6. Map recommendations
  const receivedRecommendations: FriendRecommendation[] = [];
  const sentRecommendations: FriendRecommendation[] = [];
  const latestRecTimeByUser = new Map<string, string>();
  const unreadRecTimeByUser = new Map<string, string>();

  for (const r of recsList) {
    const mapped: FriendRecommendation = {
      id: r.id,
      sender_id: r.sender_id,
      recipient_id: r.recipient_id,
      title: r.title,
      artist: r.artist,
      artwork_url: r.artwork_url,
      preview_url: r.preview_url,
      external_url: r.external_url,
      message: null,
      is_read: r.is_read,
      created_at: r.created_at,
      sender: profileMap.get(r.sender_id) ?? fallbackProfile(r.sender_id),
      recipient:
        profileMap.get(r.recipient_id) ?? fallbackProfile(r.recipient_id),
    };

    const otherId = r.sender_id === user.id ? r.recipient_id : r.sender_id;
    const prevLatest = latestRecTimeByUser.get(otherId);
    if (!prevLatest || r.created_at > prevLatest) {
      latestRecTimeByUser.set(otherId, r.created_at);
    }

    if (r.recipient_id === user.id) {
      receivedRecommendations.push(mapped);
      if (!r.is_read) {
        const prevUnread = unreadRecTimeByUser.get(otherId);
        if (!prevUnread || r.created_at > prevUnread) {
          unreadRecTimeByUser.set(otherId, r.created_at);
        }
      }
    } else {
      sentRecommendations.push(mapped);
    }
  }

  // 7. Build favorites list sorted LINE-style (unread gifts first, then latest interaction)
  const friends: FriendshipRecord[] = Array.from(favoriteMap.entries())
    .filter(([friendId]) => friendId !== user.id)
    .map(([friendId, createdAt]) => ({
      id: `fav-${friendId}`,
      requester_id: user.id,
      addressee_id: friendId,
      status: "accepted" as const,
      created_at: createdAt,
      updated_at: latestRecTimeByUser.get(friendId) ?? createdAt,
      friend: profileMap.get(friendId) ?? fallbackProfile(friendId),
    }))
    .sort((a, b) => {
      const aUnread = unreadRecTimeByUser.get(a.friend.id) ?? "";
      const bUnread = unreadRecTimeByUser.get(b.friend.id) ?? "";
      if (aUnread && !bUnread) return -1;
      if (!aUnread && bUnread) return 1;
      if (aUnread && bUnread && aUnread !== bUnread) {
        return bUnread.localeCompare(aUnread);
      }
      const aTime = a.updated_at > a.created_at ? a.updated_at : a.created_at;
      const bTime = b.updated_at > b.created_at ? b.updated_at : b.created_at;
      return bTime.localeCompare(aTime);
    });

  return {
    data: {
      friends,
      incomingRequests: [],
      outgoingRequests: [],
      friendSongs,
      receivedRecommendations,
      sentRecommendations,
    },
  };
}

export async function searchUsersAction(
  query: string
): Promise<{ data?: Profile[]; error?: string }> {
  const supabase = await createClient();
  if (!supabase) {
    return { error: "Supabase is not configured" };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const { t } = await getServerI18n();
    return { error: t("errors.loginRequired") };
  }

  const cleaned = query.trim().replace(/^@/, "");
  if (cleaned.length < 1) {
    return { data: [] };
  }

  // Prefer RPC that filters out empty default guest accounts in SQL
  const { data: rpcData, error: rpcError } = await supabase.rpc(
    "search_discoverable_profiles",
    {
      search_query: cleaned,
      max_results: 12,
    }
  );

  if (!rpcError) {
    return { data: (rpcData as Profile[] | null) ?? [] };
  }

  // Fallback if migration 004 has not been applied yet
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .neq("id", user.id)
    .or(`username.ilike.%${cleaned}%,display_name.ilike.%${cleaned}%`)
    .limit(24);

  if (error) {
    return { error: error.message };
  }

  const profiles = ((data as Profile[] | null) ?? []).filter(
    (p) => !(p.is_anonymous && p.username.startsWith("guest_"))
  );

  return { data: profiles.slice(0, 12) };
}

export async function addFavoriteFriendAction(
  targetUserId: string
): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient();
  if (!supabase) {
    return { error: "Supabase is not configured" };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const { t } = await getServerI18n();
    return { error: t("errors.loginRequired") };
  }

  if (targetUserId === user.id) {
    const { t } = await getServerI18n();
    return { error: t("errors.cannotRequestSelf") };
  }

  const { error } = await supabase
    .from("favorite_friends")
    .upsert(
      { user_id: user.id, friend_id: targetUserId },
      { onConflict: "user_id,friend_id", ignoreDuplicates: true }
    );

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/");
  return { success: true };
}

export async function removeFavoriteFriendAction(
  targetUserId: string
): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient();
  if (!supabase) {
    return { error: "Supabase is not configured" };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const { t } = await getServerI18n();
    return { error: t("errors.loginRequired") };
  }

  const { error } = await supabase
    .from("favorite_friends")
    .delete()
    .eq("user_id", user.id)
    .eq("friend_id", targetUserId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/");
  return { success: true };
}

export async function sendRecommendationAction(
  input: FriendRecommendationInput
): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient();
  if (!supabase) {
    return { error: "Supabase is not configured" };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const { t } = await getServerI18n();
    return { error: t("errors.loginRequired") };
  }

  // Enforce 1 recommendation per friend per day (JST)
  const nowJst = new Date(Date.now() + 9 * 60 * 60 * 1000);
  const yyyy = nowJst.getUTCFullYear();
  const mm = String(nowJst.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(nowJst.getUTCDate()).padStart(2, "0");
  const startOfTodayJstIso = `${yyyy}-${mm}-${dd}T00:00:00+09:00`;

  const { count: sentTodayCount, error: countErr } = await supabase
    .from("friend_recommendations")
    .select("id", { count: "exact", head: true })
    .eq("sender_id", user.id)
    .eq("recipient_id", input.recipient_id)
    .gte("created_at", startOfTodayJstIso);

  if (countErr) {
    return { error: countErr.message };
  }

  if ((sentTodayCount ?? 0) >= 1) {
    const { t } = await getServerI18n();
    return { error: t("errors.dailyRecLimit") };
  }

  const { error } = await supabase.from("friend_recommendations").insert({
    sender_id: user.id,
    recipient_id: input.recipient_id,
    title: input.title.trim(),
    artist: input.artist?.trim() || null,
    artwork_url: input.artwork_url || null,
    preview_url: input.preview_url || null,
    external_url: input.external_url || null,
    message: null,
  });

  if (error) {
    return { error: error.message };
  }

  // Also ensure sender's favorite_friends has recipient (DB trigger handles both sides when 005 is applied)
  await supabase
    .from("favorite_friends")
    .upsert(
      { user_id: user.id, friend_id: input.recipient_id },
      { onConflict: "user_id,friend_id", ignoreDuplicates: true }
    );

  // Best-effort Web Push notification to recipient (never blocks gift delivery)
  try {
    const { data: senderProfile } = await supabase
      .from("profiles")
      .select("display_name, username")
      .eq("id", user.id)
      .maybeSingle();

    const senderName =
      senderProfile?.display_name || senderProfile?.username || "Sounday";

    await sendGiftPushNotification({
      recipientId: input.recipient_id,
      senderName,
      songTitle: input.title.trim(),
      artist: input.artist?.trim() || null,
    });
  } catch (pushErr) {
    console.warn("Gift push notification skipped:", pushErr);
  }

  revalidatePath("/");
  return { success: true };
}

export async function markRecommendationReadAction(
  recommendationId: string
): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient();
  if (!supabase) {
    return { error: "Supabase is not configured" };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const { t } = await getServerI18n();
    return { error: t("errors.loginRequired") };
  }

  const { error } = await supabase
    .from("friend_recommendations")
    .update({ is_read: true })
    .eq("id", recommendationId)
    .eq("recipient_id", user.id);

  if (error) return { error: error.message };
  return { success: true };
}

export async function deleteRecommendationAction(
  recommendationId: string
): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient();
  if (!supabase) {
    return { error: "Supabase is not configured" };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const { t } = await getServerI18n();
    return { error: t("errors.loginRequired") };
  }

  const { error } = await supabase
    .from("friend_recommendations")
    .delete()
    .eq("id", recommendationId)
    .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`);

  if (error) return { error: error.message };
  return { success: true };
}

export async function toggleSongReactionAction(
  songId: string,
  emoji: ReactionEmoji
): Promise<{ reacted?: boolean; error?: string }> {
  const supabase = await createClient();
  if (!supabase) {
    return { error: "Supabase is not configured" };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const { t } = await getServerI18n();
    return { error: t("errors.loginRequired") };
  }

  const { data: existing } = await supabase
    .from("song_reactions")
    .select("id")
    .eq("song_id", songId)
    .eq("user_id", user.id)
    .eq("emoji", emoji)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("song_reactions")
      .delete()
      .eq("id", existing.id);
    if (error) return { error: error.message };
    return { reacted: false };
  }

  const { error } = await supabase.from("song_reactions").insert({
    song_id: songId,
    user_id: user.id,
    emoji,
  });

  if (error) return { error: error.message };
  return { reacted: true };
}

export async function updateFavoriteSongAction(
  favoriteSong: FavoriteSong | null
): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient();
  if (!supabase) {
    return { error: "Supabase is not configured" };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const { t } = await getServerI18n();
    return { error: t("errors.loginRequired") };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ favorite_song: favoriteSong })
    .eq("id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/");
  return { success: true };
}
