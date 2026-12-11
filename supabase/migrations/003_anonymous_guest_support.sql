-- Music Log App (Sounday) Anonymous Guest Account Support
-- 003_anonymous_guest_support.sql
--
-- Supabase Dashboard setup required:
--   Authentication -> Providers -> Anonymous Sign-Ins -> Enable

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

  -- Avoid username collision by appending a short suffix if already taken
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

  INSERT INTO public.profiles (id, username, display_name, is_public)
  VALUES (
    NEW.id,
    final_username,
    final_display_name,
    true
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
