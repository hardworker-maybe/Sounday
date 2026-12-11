"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getServerI18n } from "@/lib/i18n/server";
import type { Profile, SongLog, SongLogInput } from "@/types/song";

export async function createSongAction(
  input: SongLogInput
): Promise<{ data?: SongLog; error?: string }> {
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

  const { data, error } = await supabase
    .from("song_logs")
    .insert({
      user_id: user.id,
      listened_date: input.listened_date,
      title: input.title.trim(),
      artist: input.artist?.trim() || null,
      artwork_url: input.artwork_url || null,
      preview_url: input.preview_url || null,
      external_url: input.external_url || null,
      rating: input.rating ?? null,
      tags: input.tags ?? [],
      memo: input.memo?.trim() || null,
      bpm: input.bpm ?? null,
      musical_key: input.musical_key?.trim() || null,
      is_public: input.is_public ?? true,
    })
    .select("*")
    .single();

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/");
  return { data: data as SongLog };
}

export async function bulkCreateSongsAction(
  inputs: SongLogInput[]
): Promise<{ data?: SongLog[]; error?: string }> {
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

  if (inputs.length === 0) {
    return { data: [] };
  }

  const rows = inputs.map((input) => ({
    user_id: user.id,
    listened_date: input.listened_date,
    title: input.title.trim(),
    artist: input.artist?.trim() || null,
    artwork_url: input.artwork_url || null,
    preview_url: input.preview_url || null,
    external_url: input.external_url || null,
    rating: input.rating ?? null,
    tags: input.tags ?? [],
    memo: input.memo?.trim() || null,
    bpm: input.bpm ?? null,
    musical_key: input.musical_key?.trim() || null,
    is_public: input.is_public ?? true,
  }));

  const { data, error } = await supabase
    .from("song_logs")
    .insert(rows)
    .select("*");

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/");
  return { data: (data as SongLog[]) ?? [] };
}

export async function updateSongAction(
  id: string,
  input: Partial<SongLogInput>
): Promise<{ data?: SongLog; error?: string }> {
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

  const { data, error } = await supabase
    .from("song_logs")
    .update({
      ...(input.listened_date !== undefined && {
        listened_date: input.listened_date,
      }),
      ...(input.title !== undefined && { title: input.title.trim() }),
      ...(input.artist !== undefined && {
        artist: input.artist?.trim() || null,
      }),
      ...(input.artwork_url !== undefined && {
        artwork_url: input.artwork_url || null,
      }),
      ...(input.preview_url !== undefined && {
        preview_url: input.preview_url || null,
      }),
      ...(input.external_url !== undefined && {
        external_url: input.external_url || null,
      }),
      ...(input.rating !== undefined && { rating: input.rating }),
      ...(input.tags !== undefined && { tags: input.tags }),
      ...(input.memo !== undefined && { memo: input.memo?.trim() || null }),
      ...(input.bpm !== undefined && { bpm: input.bpm }),
      ...(input.musical_key !== undefined && {
        musical_key: input.musical_key?.trim() || null,
      }),
      ...(input.is_public !== undefined && { is_public: input.is_public }),
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/");
  revalidatePath(`/share/${id}`);
  return { data: data as SongLog };
}

export async function deleteSongAction(
  id: string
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
    .from("song_logs")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/");
  return { success: true };
}

export async function updateProfileVisibilityAction(
  isPublic: boolean
): Promise<{ data?: Profile; error?: string }> {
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

  const { data, error } = await supabase
    .from("profiles")
    .update({ is_public: isPublic })
    .eq("id", user.id)
    .select("*")
    .single();

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/");
  return { data: data as Profile };
}

export async function updateProfileAction(input: {
  username: string;
  display_name: string | null;
}): Promise<{ data?: Profile; error?: string }> {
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

  const cleanUsername = input.username
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "");

  if (cleanUsername.length < 2 || cleanUsername.length > 24) {
    const { t } = await getServerI18n();
    return {
      error: t("errors.handleValidation"),
    };
  }

  const cleanDisplayName = input.display_name?.trim().slice(0, 32) || null;

  const { data, error } = await supabase
    .from("profiles")
    .upsert(
      {
        id: user.id,
        username: cleanUsername,
        display_name: cleanDisplayName,
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      const { t } = await getServerI18n();
      return { error: t("errors.handleTaken") };
    }
    return { error: error.message };
  }

  revalidatePath("/");
  revalidatePath(`/u/${cleanUsername}`);
  return { data: data as Profile };
}
