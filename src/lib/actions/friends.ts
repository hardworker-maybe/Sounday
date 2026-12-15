"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getServerI18n } from "@/lib/i18n/server";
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

  // 1. Fetch friendships involving current user
  const { data: rawFriendships, error: friendshipErr } = await supabase
    .from("friendships")
    .select("*")
    .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`)
    .order("created_at", { ascending: false });

  if (friendshipErr) {
    if (isMissingTableError(friendshipErr.message, friendshipErr.code)) {
      return {
        data: {
          friends: [],
          incomingRequests: [],
          outgoingRequests: [],
          friendSongs: [],
          receivedRecommendations: [],
          sentRecommendations: [],
          schemaNotReady: true,
        },
      };
    }
    return { error: friendshipErr.message };
  }

  const friendshipsList = rawFriendships ?? [];

  // Collect all related profile IDs
  const profileIds = new Set<string>([user.id]);
  for (const row of friendshipsList) {
    profileIds.add(row.requester_id);
    profileIds.add(row.addressee_id);
  }

  // Fetch recommendations involving current user
  const { data: rawRecs, error: recsErr } = await supabase
    .from("friend_recommendations")
    .select("*")
    .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`)
    .order("created_at", { ascending: false })
    .limit(60);

  if (recsErr && !isMissingTableError(recsErr.message, recsErr.code)) {
    return { error: recsErr.message };
  }

  const recsList = rawRecs ?? [];
  for (const r of recsList) {
    profileIds.add(r.sender_id);
    profileIds.add(r.recipient_id);
  }

  // Fetch profiles map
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

  const friends: FriendshipRecord[] = [];
  const incomingRequests: FriendshipRecord[] = [];
  const outgoingRequests: FriendshipRecord[] = [];
  const acceptedFriendIds: string[] = [];

  for (const row of friendshipsList) {
    const otherId =
      row.requester_id === user.id ? row.addressee_id : row.requester_id;
    const record: FriendshipRecord = {
      id: row.id,
      requester_id: row.requester_id,
      addressee_id: row.addressee_id,
      status: row.status,
      created_at: row.created_at,
      updated_at: row.updated_at,
      friend: profileMap.get(otherId) ?? fallbackProfile(otherId),
    };

    if (row.status === "accepted") {
      friends.push(record);
      acceptedFriendIds.push(otherId);
    } else if (row.addressee_id === user.id) {
      incomingRequests.push(record);
    } else {
      outgoingRequests.push(record);
    }
  }

  // 2. Fetch accepted friends' song logs (recent 120)
  let friendSongs: FriendSongLog[] = [];
  if (acceptedFriendIds.length > 0) {
    const { data: rawSongs } = await supabase
      .from("song_logs")
      .select("*")
      .in("user_id", acceptedFriendIds)
      .eq("is_public", true)
      .order("listened_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(120);

    const songsList = (rawSongs as SongLog[] | null) ?? [];
    const songIds = songsList.map((s) => s.id);

    // Fetch reactions for these songs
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

    friendSongs = songsList.map((song) => {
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
  }

  // 3. Map recommendations
  const receivedRecommendations: FriendRecommendation[] = [];
  const sentRecommendations: FriendRecommendation[] = [];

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
      message: r.message,
      is_read: r.is_read,
      created_at: r.created_at,
      sender: profileMap.get(r.sender_id) ?? fallbackProfile(r.sender_id),
      recipient:
        profileMap.get(r.recipient_id) ?? fallbackProfile(r.recipient_id),
    };
    if (r.recipient_id === user.id) {
      receivedRecommendations.push(mapped);
    } else {
      sentRecommendations.push(mapped);
    }
  }

  return {
    data: {
      friends,
      incomingRequests,
      outgoingRequests,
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

export async function sendFriendRequestAction(
  targetUserId: string
): Promise<{ status?: "pending" | "accepted"; error?: string }> {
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

  // Check if an existing friendship or inverse request exists
  const { data: existing } = await supabase
    .from("friendships")
    .select("*")
    .or(
      `and(requester_id.eq.${user.id},addressee_id.eq.${targetUserId}),and(requester_id.eq.${targetUserId},addressee_id.eq.${user.id})`
    )
    .maybeSingle();

  if (existing) {
    if (existing.status === "accepted") {
      const { t } = await getServerI18n();
      return { error: t("errors.alreadyFriends") };
    }
    // If the other user already requested us, auto-accept!
    if (existing.addressee_id === user.id) {
      const { error: acceptErr } = await supabase
        .from("friendships")
        .update({ status: "accepted", updated_at: new Date().toISOString() })
        .eq("id", existing.id);

      if (acceptErr) return { error: acceptErr.message };
      revalidatePath("/");
      return { status: "accepted" };
    }
    const { t } = await getServerI18n();
    return { error: t("errors.alreadyRequested") };
  }

  const { error } = await supabase.from("friendships").insert({
    requester_id: user.id,
    addressee_id: targetUserId,
    status: "pending",
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/");
  return { status: "pending" };
}

export async function respondFriendRequestAction(
  friendshipId: string,
  accept: boolean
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

  if (accept) {
    const { error } = await supabase
      .from("friendships")
      .update({ status: "accepted", updated_at: new Date().toISOString() })
      .eq("id", friendshipId)
      .eq("addressee_id", user.id);

    if (error) return { error: error.message };
  } else {
    const { error } = await supabase
      .from("friendships")
      .delete()
      .eq("id", friendshipId)
      .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);

    if (error) return { error: error.message };
  }

  revalidatePath("/");
  return { success: true };
}

export async function removeFriendAction(
  friendshipId: string
): Promise<{ success?: boolean; error?: string }> {
  return respondFriendRequestAction(friendshipId, false);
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
    message: input.message?.trim() || null,
  });

  if (error) {
    return { error: error.message };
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
