import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { SEED_SONGS } from "@/data/seedSongs";
import { ShareSongCard } from "@/components/share/ShareSongCard";
import type { SongLog } from "@/types/song";

export const dynamic = "force-dynamic";

interface SharePageProps {
  params: Promise<{ id: string }>;
}

async function fetchSong(id: string): Promise<SongLog | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    if (supabase) {
      const { data } = await supabase
        .from("song_logs")
        .select("*")
        .eq("id", id)
        .eq("is_public", true)
        .maybeSingle();
      if (data) return data as SongLog;
    }
  }
  return SEED_SONGS.find((s) => s.id === id) ?? null;
}

export async function generateMetadata({
  params,
}: SharePageProps): Promise<Metadata> {
  const { id } = await params;
  const song = await fetchSong(id);

  if (!song) {
    return {
      title: "新しく聞いた曲☆",
    };
  }

  const title = `${song.title}${
    song.artist ? ` - ${song.artist}` : ""
  } | 新しく聞いた曲☆`;
  const description =
    song.memo || `${song.listened_date} に聴いた曲の記録`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "music.song",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function ShareSongPage({ params }: SharePageProps) {
  const { id } = await params;
  const song = await fetchSong(id);
  return <ShareSongCard songId={id} initialSong={song} />;
}
