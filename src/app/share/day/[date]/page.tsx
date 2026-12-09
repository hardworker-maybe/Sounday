import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { SEED_SONGS } from "@/data/seedSongs";
import { ShareDayView } from "@/components/share/ShareDayView";
import type { SongLog } from "@/types/song";

export const dynamic = "force-dynamic";

interface ShareDayPageProps {
  params: Promise<{ date: string }>;
}

async function fetchDaySongs(date: string): Promise<SongLog[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    if (supabase) {
      const { data } = await supabase
        .from("song_logs")
        .select("*")
        .eq("listened_date", date)
        .eq("is_public", true)
        .order("created_at", { ascending: true });
      if (data && data.length > 0) return data as SongLog[];
    }
  }
  return SEED_SONGS.filter((s) => s.listened_date === date && s.is_public);
}

export async function generateMetadata({
  params,
}: ShareDayPageProps): Promise<Metadata> {
  const { date } = await params;
  const songs = await fetchDaySongs(date);
  const title = `${date} に聴いた曲（${songs.length}曲） | 新しく聞いた曲☆`;
  const description =
    songs.length > 0
      ? songs.map((s) => s.title).join(" / ")
      : `${date} の音楽ログ`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function ShareDayPage({ params }: ShareDayPageProps) {
  const { date } = await params;
  const songs = await fetchDaySongs(date);
  return <ShareDayView date={date} initialSongs={songs} />;
}
