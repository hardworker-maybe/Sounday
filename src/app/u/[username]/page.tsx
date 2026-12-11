import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { SongList } from "@/components/songs/SongList";
import type { Profile, SongLog } from "@/types/song";

export const dynamic = "force-dynamic";

interface PublicProfilePageProps {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({ params }: PublicProfilePageProps) {
  const { username } = await params;
  return {
    title: `@${username} の音楽ログ | Sounday`,
    description: `@${username} が新しく聴いた曲の記録一覧`,
  };
}

export default async function PublicProfilePage({
  params,
}: PublicProfilePageProps) {
  const { username } = await params;

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    if (supabase) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("username", username)
        .eq("is_public", true)
        .maybeSingle();

      if (profile) {
        const { data: songs } = await supabase
          .from("song_logs")
          .select("*")
          .eq("user_id", profile.id)
          .eq("is_public", true)
          .order("listened_date", { ascending: false })
          .order("created_at", { ascending: false });

        return (
          <SongList
            mode="supabase"
            readOnly={true}
            profile={profile as Profile}
            initialSongs={(songs as SongLog[] | null) ?? []}
          />
        );
      }

      notFound();
    }
  }

  notFound();
}
