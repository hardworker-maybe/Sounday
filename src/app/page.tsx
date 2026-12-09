import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { DEMO_PROFILE, SEED_SONGS } from "@/data/seedSongs";
import { SongList } from "@/components/songs/SongList";
import type { Profile, SongLog } from "@/types/song";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const supabaseReady = isSupabaseConfigured();

  if (supabaseReady) {
    const supabase = await createClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const [{ data: profile }, { data: songs }] = await Promise.all([
          supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
          supabase
            .from("song_logs")
            .select("*")
            .eq("user_id", user.id)
            .order("listened_date", { ascending: false })
            .order("created_at", { ascending: false }),
        ]);

        return (
          <SongList
            mode="supabase"
            isSupabaseReady={true}
            profile={(profile as Profile | null) ?? null}
            initialSongs={(songs as SongLog[] | null) ?? []}
          />
        );
      }
    }
  }

  return (
    <SongList
      mode="local"
      isSupabaseReady={supabaseReady}
      profile={DEMO_PROFILE}
      initialSongs={SEED_SONGS}
    />
  );
}
