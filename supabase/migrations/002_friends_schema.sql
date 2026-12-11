-- Music Log App (Sounday) Friends Feature Schema
-- 002_friends_schema.sql

-- 0. Add favorite_song column to profiles (for friend profile showcase)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS favorite_song JSONB;

-- 1. friendships table (mutual friend requests)
CREATE TABLE IF NOT EXISTS public.friendships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  addressee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT friendships_no_self CHECK (requester_id <> addressee_id)
);

-- Ensure only one row per unordered user pair
CREATE UNIQUE INDEX IF NOT EXISTS idx_friendships_unique_pair
  ON public.friendships (LEAST(requester_id, addressee_id), GREATEST(requester_id, addressee_id));

CREATE INDEX IF NOT EXISTS idx_friendships_requester ON public.friendships (requester_id, status);
CREATE INDEX IF NOT EXISTS idx_friendships_addressee ON public.friendships (addressee_id, status);

-- 2. friend_recommendations table (song gifts with a note)
CREATE TABLE IF NOT EXISTS public.friend_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  artist TEXT,
  artwork_url TEXT,
  preview_url TEXT,
  external_url TEXT,
  message TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT recommendations_no_self CHECK (sender_id <> recipient_id)
);

CREATE INDEX IF NOT EXISTS idx_friend_recommendations_recipient
  ON public.friend_recommendations (recipient_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_friend_recommendations_sender
  ON public.friend_recommendations (sender_id, created_at DESC);

-- 3. song_reactions table (lightweight 1-tap reactions on song logs)
CREATE TABLE IF NOT EXISTS public.song_reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  song_id UUID NOT NULL REFERENCES public.song_logs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  emoji TEXT NOT NULL CHECK (emoji IN ('🎧', '🔥', '✨', '💖')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (song_id, user_id, emoji)
);

CREATE INDEX IF NOT EXISTS idx_song_reactions_song
  ON public.song_reactions (song_id);

-- Enable Row Level Security
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.friend_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.song_reactions ENABLE ROW LEVEL SECURITY;

-- Profiles: allow friends/pending requests to view each other's profile even if is_public = false
DROP POLICY IF EXISTS "Friends can view each other profiles" ON public.profiles;
CREATE POLICY "Friends can view each other profiles"
  ON public.profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.friendships f
      WHERE (f.requester_id = auth.uid() AND f.addressee_id = profiles.id)
         OR (f.addressee_id = auth.uid() AND f.requester_id = profiles.id)
    )
  );

-- Song logs: allow accepted friends to view public song logs even if profile is_public = false
DROP POLICY IF EXISTS "Accepted friends can view public song logs" ON public.song_logs;
CREATE POLICY "Accepted friends can view public song logs"
  ON public.song_logs FOR SELECT
  USING (
    is_public = true
    AND EXISTS (
      SELECT 1 FROM public.friendships f
      WHERE f.status = 'accepted'
        AND (
          (f.requester_id = auth.uid() AND f.addressee_id = song_logs.user_id)
          OR (f.addressee_id = auth.uid() AND f.requester_id = song_logs.user_id)
        )
    )
  );

-- Friendships RLS Policies
CREATE POLICY "Users can view their own friendships"
  ON public.friendships FOR SELECT
  USING (auth.uid() = requester_id OR auth.uid() = addressee_id);

CREATE POLICY "Users can create friend requests"
  ON public.friendships FOR INSERT
  WITH CHECK (auth.uid() = requester_id AND status = 'pending');

CREATE POLICY "Addressee can accept friend requests"
  ON public.friendships FOR UPDATE
  USING (auth.uid() = addressee_id)
  WITH CHECK (auth.uid() = addressee_id);

CREATE POLICY "Participants can delete friendships"
  ON public.friendships FOR DELETE
  USING (auth.uid() = requester_id OR auth.uid() = addressee_id);

-- Friend Recommendations RLS Policies
CREATE POLICY "Participants can view recommendations"
  ON public.friend_recommendations FOR SELECT
  USING (auth.uid() = sender_id OR auth.uid() = recipient_id);

CREATE POLICY "Accepted friends can send recommendations"
  ON public.friend_recommendations FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
      SELECT 1 FROM public.friendships f
      WHERE f.status = 'accepted'
        AND (
          (f.requester_id = auth.uid() AND f.addressee_id = recipient_id)
          OR (f.addressee_id = auth.uid() AND f.requester_id = recipient_id)
        )
    )
  );

CREATE POLICY "Recipient can update recommendation read state"
  ON public.friend_recommendations FOR UPDATE
  USING (auth.uid() = recipient_id)
  WITH CHECK (auth.uid() = recipient_id);

CREATE POLICY "Participants can delete recommendations"
  ON public.friend_recommendations FOR DELETE
  USING (auth.uid() = sender_id OR auth.uid() = recipient_id);

-- Song Reactions RLS Policies
CREATE POLICY "Users can view reactions on visible songs"
  ON public.song_reactions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.song_logs s
      WHERE s.id = song_reactions.song_id
    )
  );

CREATE POLICY "Users can add their own reactions"
  ON public.song_reactions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove their own reactions"
  ON public.song_reactions FOR DELETE
  USING (auth.uid() = user_id);

-- Ensure authenticated role has table privileges (RLS policies still enforce row-level security)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.friendships TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.friend_recommendations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.song_reactions TO authenticated;
