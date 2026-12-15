import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AuthStartScreen } from "@/components/auth/AuthStartScreen";
import { SongList } from "@/components/songs/SongList";
import { getServerI18n } from "@/lib/i18n/server";
import type { Profile, SongLog } from "@/types/song";

export const dynamic = "force-dynamic";

const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;

function isLastActiveStale(lastActiveAt?: string | null): boolean {
  const lastActiveMs = lastActiveAt ? Date.parse(lastActiveAt) : 0;
  return !Number.isFinite(lastActiveMs) || Date.now() - lastActiveMs > TWELVE_HOURS_MS;
}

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

        const typedProfile = profile as Profile | null;
        if (typedProfile && "last_active_at" in typedProfile) {
          if (isLastActiveStale(typedProfile.last_active_at)) {
            await supabase
              .from("profiles")
              .update({ last_active_at: new Date().toISOString() })
              .eq("id", user.id);
          }
        }

        const { t } = await getServerI18n();
        const fallbackProfile: Profile = {
          id: user.id,
          username: `guest_${user.id.replace(/-/g, "").slice(0, 8)}`,
          display_name: user.is_anonymous ? t("common.guest") : "Sounday",
          is_public: true,
          is_anonymous: Boolean(user.is_anonymous),
          created_at: user.created_at ?? new Date().toISOString(),
        };

        return (
          <SongList
            mode="supabase"
            isSupabaseReady={true}
            isAnonymous={Boolean(user.is_anonymous)}
            profile={typedProfile ?? fallbackProfile}
            initialSongs={(songs as SongLog[] | null) ?? []}
          />
        );
      }

      return <AuthStartScreen defaultTab="signup" />;
    }
  }

  return (
    <SongList
      mode="local"
      isSupabaseReady={supabaseReady}
      initialSongs={[]}
    />
  );
}
