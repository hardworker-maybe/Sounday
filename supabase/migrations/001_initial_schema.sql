-- Music Log App (新しく聞いた曲☆) Initial Schema

-- 1. profiles table
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  display_name TEXT,
  is_public BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. song_logs table
CREATE TABLE IF NOT EXISTS public.song_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  listened_date DATE NOT NULL,
  title TEXT NOT NULL,
  artist TEXT,
  artwork_url TEXT,
  preview_url TEXT,
  external_url TEXT,
  rating SMALLINT CHECK (rating >= 1 AND rating <= 5),
  tags TEXT[] NOT NULL DEFAULT '{}',
  memo TEXT,
  bpm INTEGER CHECK (bpm > 0 AND bpm <= 400),
  musical_key TEXT,
  is_public BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_song_logs_user_date
  ON public.song_logs (user_id, listened_date DESC, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_song_logs_public
  ON public.song_logs (is_public)
  WHERE is_public = true;

-- Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.song_logs ENABLE ROW LEVEL SECURITY;

-- Profiles RLS Policies
CREATE POLICY "Public profiles are viewable by everyone"
  ON public.profiles FOR SELECT
  USING (is_public = true OR auth.uid() = id);

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Song Logs RLS Policies
CREATE POLICY "Song logs are viewable by owner or when public"
  ON public.song_logs FOR SELECT
  USING (
    auth.uid() = user_id
    OR (
      is_public = true
      AND EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = song_logs.user_id AND p.is_public = true
      )
    )
  );

CREATE POLICY "Users can insert their own song logs"
  ON public.song_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own song logs"
  ON public.song_logs FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own song logs"
  ON public.song_logs FOR DELETE
  USING (auth.uid() = user_id);

-- Automatically create a profile row when a new auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  base_username TEXT;
BEGIN
  base_username := COALESCE(
    NEW.raw_user_meta_data ->> 'username',
    split_part(NEW.email, '@', 1) || '_' || substr(NEW.id::text, 1, 6)
  );

  INSERT INTO public.profiles (id, username, display_name, is_public)
  VALUES (
    NEW.id,
    regexp_replace(lower(base_username), '[^a-z0-9_-]', '', 'g'),
    COALESCE(NEW.raw_user_meta_data ->> 'display_name', split_part(NEW.email, '@', 1)),
    true
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
