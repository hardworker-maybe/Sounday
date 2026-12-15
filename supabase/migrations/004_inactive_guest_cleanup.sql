-- Music Log App (Sounday) Inactive Guest Cleanup & Search Hygiene
-- 004_inactive_guest_cleanup.sql
--
-- Features:
--   1. Tiered automatic cleanup for unlinked (anonymous) guest accounts:
--        - 0 songs & 0 friends:                       7 days inactive
--        - (0 songs & 1+ friends) OR (1+ songs & 0):  90 days inactive
--        - 1+ songs & 1+ friends:                     360 days inactive
--        - Linked (email/OAuth) accounts:             never auto-deleted
--   2. Exclude empty default guest accounts from friend search results.
--   3. Allow empty guest accounts to be deleted immediately on sign-out.
--
-- Note for automatic daily execution:
--   Enable the `pg_cron` extension in Supabase Dashboard
--   (Database -> Extensions -> pg_cron) before or after running this migration.
--   If pg_cron is enabled later, schedule with:
--     SELECT cron.schedule(
--       'cleanup-inactive-guest-accounts',
--       '0 18 * * *',
--       $$SELECT public.cleanup_inactive_guest_accounts();$$
--     );

-- 1. Add tracking columns to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_anonymous BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- Backfill existing profiles from auth.users and song_logs
UPDATE public.profiles p
SET
  is_anonymous = COALESCE(u.is_anonymous, false),
  last_active_at = GREATEST(
    COALESCE(p.created_at, now()),
    COALESCE(u.last_sign_in_at, p.created_at, now()),
    COALESCE(
      (SELECT MAX(s.created_at) FROM public.song_logs s WHERE s.user_id = p.id),
      p.created_at,
      now()
    )
  )
FROM auth.users u
WHERE u.id = p.id;

CREATE INDEX IF NOT EXISTS idx_profiles_anonymous_active
  ON public.profiles (is_anonymous, last_active_at)
  WHERE is_anonymous = true;

-- 2. Update handle_new_user() to record is_anonymous and last_active_at
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  raw_name TEXT;
  clean_name TEXT;
  fallback_username TEXT;
  final_username TEXT;
  final_display_name TEXT;
BEGIN
  fallback_username := 'guest_' || substr(replace(NEW.id::text, '-', ''), 1, 8);

  raw_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'username'), ''),
    CASE
      WHEN NEW.email IS NOT NULL AND NEW.email <> '' THEN
        split_part(NEW.email, '@', 1) || '_' || substr(replace(NEW.id::text, '-', ''), 1, 6)
      ELSE
        fallback_username
    END
  );

  clean_name := regexp_replace(lower(raw_name), '[^a-z0-9_-]', '', 'g');
  IF clean_name IS NULL OR length(clean_name) < 2 THEN
    clean_name := fallback_username;
  END IF;

  final_username := clean_name;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE username = final_username) THEN
    final_username := left(clean_name, 16) || '_' || substr(replace(NEW.id::text, '-', ''), 1, 6);
  END IF;

  final_display_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'display_name'), ''),
    CASE
      WHEN NEW.email IS NOT NULL AND NEW.email <> '' THEN
        split_part(NEW.email, '@', 1)
      ELSE
        'ゲスト'
    END
  );

  INSERT INTO public.profiles (id, username, display_name, is_public, is_anonymous, last_active_at)
  VALUES (
    NEW.id,
    final_username,
    final_display_name,
    true,
    COALESCE(NEW.is_anonymous, false),
    now()
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 3. Sync is_anonymous & last_sign_in_at when auth.users is updated (e.g. guest links email)
CREATE OR REPLACE FUNCTION public.handle_auth_user_updated()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.is_anonymous IS DISTINCT FROM OLD.is_anonymous
     OR NEW.last_sign_in_at IS DISTINCT FROM OLD.last_sign_in_at THEN
    UPDATE public.profiles
    SET
      is_anonymous = COALESCE(NEW.is_anonymous, false),
      last_active_at = GREATEST(
        COALESCE(last_active_at, now()),
        COALESCE(NEW.last_sign_in_at, now())
      )
    WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_updated ON auth.users;
CREATE TRIGGER on_auth_user_updated
  AFTER UPDATE OF is_anonymous, last_sign_in_at ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_auth_user_updated();

-- 4. Automatically touch last_active_at on user write activity
CREATE OR REPLACE FUNCTION public.touch_profile_last_active()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_TABLE_NAME = 'song_logs' THEN
    UPDATE public.profiles
    SET last_active_at = now()
    WHERE id = COALESCE(NEW.user_id, OLD.user_id);
  ELSIF TG_TABLE_NAME = 'friendships' THEN
    IF TG_OP = 'INSERT' THEN
      UPDATE public.profiles SET last_active_at = now() WHERE id = NEW.requester_id;
    ELSE
      UPDATE public.profiles
      SET last_active_at = now()
      WHERE id IN (NEW.requester_id, NEW.addressee_id);
    END IF;
  ELSIF TG_TABLE_NAME = 'song_reactions' THEN
    UPDATE public.profiles SET last_active_at = now() WHERE id = NEW.user_id;
  ELSIF TG_TABLE_NAME = 'friend_recommendations' THEN
    UPDATE public.profiles SET last_active_at = now() WHERE id = NEW.sender_id;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_touch_active_song_logs ON public.song_logs;
CREATE TRIGGER trg_touch_active_song_logs
  AFTER INSERT OR UPDATE OR DELETE ON public.song_logs
  FOR EACH ROW EXECUTE FUNCTION public.touch_profile_last_active();

DROP TRIGGER IF EXISTS trg_touch_active_friendships ON public.friendships;
CREATE TRIGGER trg_touch_active_friendships
  AFTER INSERT OR UPDATE ON public.friendships
  FOR EACH ROW EXECUTE FUNCTION public.touch_profile_last_active();

DROP TRIGGER IF EXISTS trg_touch_active_reactions ON public.song_reactions;
CREATE TRIGGER trg_touch_active_reactions
  AFTER INSERT ON public.song_reactions
  FOR EACH ROW EXECUTE FUNCTION public.touch_profile_last_active();

DROP TRIGGER IF EXISTS trg_touch_active_recommendations ON public.friend_recommendations;
CREATE TRIGGER trg_touch_active_recommendations
  AFTER INSERT ON public.friend_recommendations
  FOR EACH ROW EXECUTE FUNCTION public.touch_profile_last_active();

-- 5. Tiered cleanup function for inactive anonymous guest accounts
CREATE OR REPLACE FUNCTION public.cleanup_inactive_guest_accounts()
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER := 0;
BEGIN
  WITH guest_stats AS (
    SELECT
      u.id,
      GREATEST(
        COALESCE(p.last_active_at, u.created_at),
        COALESCE(u.last_sign_in_at, u.created_at),
        u.created_at
      ) AS last_active,
      EXISTS (
        SELECT 1 FROM public.song_logs s WHERE s.user_id = u.id
      ) AS has_songs,
      EXISTS (
        SELECT 1 FROM public.friendships f
        WHERE f.requester_id = u.id OR f.addressee_id = u.id
      ) AS has_friends
    FROM auth.users u
    LEFT JOIN public.profiles p ON p.id = u.id
    WHERE u.is_anonymous = true
  ),
  expired_guests AS (
    SELECT id
    FROM guest_stats
    WHERE
      -- Tier 1: 0 songs & 0 friends -> 7 days
      (NOT has_songs AND NOT has_friends AND last_active < now() - INTERVAL '7 days')
      -- Tier 2: (0 songs & 1+ friends) OR (1+ songs & 0 friends) -> 90 days
      OR (((NOT has_songs AND has_friends) OR (has_songs AND NOT has_friends))
          AND last_active < now() - INTERVAL '90 days')
      -- Tier 3: 1+ songs & 1+ friends -> 360 days
      OR (has_songs AND has_friends AND last_active < now() - INTERVAL '360 days')
  ),
  deleted AS (
    DELETE FROM auth.users
    WHERE id IN (SELECT id FROM expired_guests)
    RETURNING id
  )
  SELECT COUNT(*) INTO deleted_count FROM deleted;

  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth;

REVOKE ALL ON FUNCTION public.cleanup_inactive_guest_accounts() FROM PUBLIC, anon, authenticated;

-- Schedule daily cleanup via pg_cron if the extension is enabled (03:00 JST / 18:00 UTC)
DO $$
DECLARE
  existing_job_id BIGINT;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'cron') THEN
    SELECT jobid INTO existing_job_id
    FROM cron.job
    WHERE jobname = 'cleanup-inactive-guest-accounts'
    LIMIT 1;

    IF existing_job_id IS NOT NULL THEN
      PERFORM cron.unschedule(existing_job_id);
    END IF;

    PERFORM cron.schedule(
      'cleanup-inactive-guest-accounts',
      '0 18 * * *',
      'SELECT public.cleanup_inactive_guest_accounts();'
    );
  ELSE
    RAISE NOTICE 'pg_cron extension is not enabled yet. Enable pg_cron in Supabase Dashboard and schedule cleanup_inactive_guest_accounts().';
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'Could not auto-schedule pg_cron job: %', SQLERRM;
END $$;

-- 6. Friend search RPC that excludes empty default guest accounts
CREATE OR REPLACE FUNCTION public.search_discoverable_profiles(
  search_query TEXT,
  max_results INTEGER DEFAULT 12
)
RETURNS SETOF public.profiles AS $$
DECLARE
  cleaned TEXT;
  safe_limit INTEGER;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN;
  END IF;

  cleaned := regexp_replace(trim(COALESCE(search_query, '')), '^@', '');
  IF length(cleaned) < 1 THEN
    RETURN;
  END IF;

  safe_limit := LEAST(GREATEST(COALESCE(max_results, 12), 1), 30);

  RETURN QUERY
  SELECT p.*
  FROM public.profiles p
  WHERE p.id <> auth.uid()
    AND (
      p.is_public = true
      OR EXISTS (
        SELECT 1 FROM public.friendships f
        WHERE (f.requester_id = auth.uid() AND f.addressee_id = p.id)
           OR (f.addressee_id = auth.uid() AND f.requester_id = p.id)
      )
    )
    AND (
      p.username ILIKE '%' || cleaned || '%'
      OR COALESCE(p.display_name, '') ILIKE '%' || cleaned || '%'
    )
    -- Exclude empty default guest accounts (0 songs & still using guest_* handle)
    AND NOT (
      p.is_anonymous = true
      AND p.username LIKE 'guest\_%' ESCAPE '\'
      AND NOT EXISTS (
        SELECT 1 FROM public.song_logs s WHERE s.user_id = p.id
      )
    )
  ORDER BY
    p.is_anonymous ASC,
    p.last_active_at DESC,
    p.created_at DESC
  LIMIT safe_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.search_discoverable_profiles(TEXT, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.search_discoverable_profiles(TEXT, INTEGER) TO authenticated;

-- 7. Delete current user's account immediately on sign-out if it is an empty guest
CREATE OR REPLACE FUNCTION public.delete_my_empty_guest_account()
RETURNS BOOLEAN AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_is_anon BOOLEAN := false;
BEGIN
  IF v_uid IS NULL THEN
    RETURN false;
  END IF;

  SELECT COALESCE(is_anonymous, false)
  INTO v_is_anon
  FROM auth.users
  WHERE id = v_uid;

  IF NOT v_is_anon THEN
    RETURN false;
  END IF;

  -- Only delete if the guest has 0 songs and 0 friendships
  IF EXISTS (SELECT 1 FROM public.song_logs WHERE user_id = v_uid) THEN
    RETURN false;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.friendships
    WHERE requester_id = v_uid OR addressee_id = v_uid
  ) THEN
    RETURN false;
  END IF;

  DELETE FROM auth.users WHERE id = v_uid;
  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth;

REVOKE ALL ON FUNCTION public.delete_my_empty_guest_account() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_my_empty_guest_account() TO authenticated;
