-- Music Log App (Sounday) Open Community & Favorite Friends Schema
-- 005_open_friends_favorites.sql
--
-- Features:
--   1. Open community access for all authenticated members (no friend request needed):
--        - All authenticated members can view profiles & public song logs.
--        - Any authenticated member can gift a song to any other member.
--   2. Personal `favorite_friends` list (one-way pin/favorite, no notifications).
--   3. Automatic addition to `favorite_friends` for both sender and recipient
--      whenever a song is gifted (LINE chat-list style).

-- 1. Personal favorite_friends table
CREATE TABLE IF NOT EXISTS public.favorite_friends (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  friend_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, friend_id),
  CONSTRAINT favorite_friends_no_self CHECK (user_id <> friend_id)
);

CREATE INDEX IF NOT EXISTS idx_favorite_friends_user_created
  ON public.favorite_friends (user_id, created_at DESC);

ALTER TABLE public.favorite_friends ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own favorite friends" ON public.favorite_friends;
CREATE POLICY "Users can view their own favorite friends"
  ON public.favorite_friends FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can add their own favorite friends" ON public.favorite_friends;
CREATE POLICY "Users can add their own favorite friends"
  ON public.favorite_friends FOR INSERT
  WITH CHECK (auth.uid() = user_id AND user_id <> friend_id);

DROP POLICY IF EXISTS "Users can remove their own favorite friends" ON public.favorite_friends;
CREATE POLICY "Users can remove their own favorite friends"
  ON public.favorite_friends FOR DELETE
  USING (auth.uid() = user_id);

GRANT SELECT, INSERT, DELETE ON TABLE public.favorite_friends TO authenticated;

-- 2. Open community RLS policies for authenticated members
DROP POLICY IF EXISTS "Authenticated members can view all profiles" ON public.profiles;
CREATE POLICY "Authenticated members can view all profiles"
  ON public.profiles FOR SELECT
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated members can view public song logs" ON public.song_logs;
CREATE POLICY "Authenticated members can view public song logs"
  ON public.song_logs FOR SELECT
  USING (auth.uid() IS NOT NULL AND is_public = true);

DROP POLICY IF EXISTS "Accepted friends can send recommendations" ON public.friend_recommendations;
DROP POLICY IF EXISTS "Authenticated members can send recommendations" ON public.friend_recommendations;
CREATE POLICY "Authenticated members can send recommendations"
  ON public.friend_recommendations FOR INSERT
  WITH CHECK (auth.uid() = sender_id AND sender_id <> recipient_id);

-- 3. Auto-add both participants to favorite_friends when a song is gifted
CREATE OR REPLACE FUNCTION public.auto_add_favorite_friends_on_recommendation()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.favorite_friends (user_id, friend_id)
  VALUES
    (NEW.sender_id, NEW.recipient_id),
    (NEW.recipient_id, NEW.sender_id)
  ON CONFLICT (user_id, friend_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_recommendation_auto_favorite ON public.friend_recommendations;
CREATE TRIGGER on_recommendation_auto_favorite
  AFTER INSERT ON public.friend_recommendations
  FOR EACH ROW EXECUTE FUNCTION public.auto_add_favorite_friends_on_recommendation();

-- 4. Backfill favorite_friends from existing accepted friendships & recommendation history
INSERT INTO public.favorite_friends (user_id, friend_id, created_at)
SELECT requester_id, addressee_id, created_at
FROM public.friendships
WHERE status = 'accepted'
ON CONFLICT (user_id, friend_id) DO NOTHING;

INSERT INTO public.favorite_friends (user_id, friend_id, created_at)
SELECT addressee_id, requester_id, created_at
FROM public.friendships
WHERE status = 'accepted'
ON CONFLICT (user_id, friend_id) DO NOTHING;

INSERT INTO public.favorite_friends (user_id, friend_id, created_at)
SELECT sender_id, recipient_id, MIN(created_at)
FROM public.friend_recommendations
GROUP BY sender_id, recipient_id
ON CONFLICT (user_id, friend_id) DO NOTHING;

INSERT INTO public.favorite_friends (user_id, friend_id, created_at)
SELECT recipient_id, sender_id, MIN(created_at)
FROM public.friend_recommendations
GROUP BY recipient_id, sender_id
ON CONFLICT (user_id, friend_id) DO NOTHING;
