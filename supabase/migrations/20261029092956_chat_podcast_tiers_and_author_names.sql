/*
# Live member chat, free/premium podcast episodes, and server-set author names

1. Author names
- New trigger function sets author_name from the signed-in member's profile on insert, so clients cannot spoof it.
- Applied to forum_topics, forum_comments and chat_messages.

2. Forum fixes
- forum_comments inserts need topic_id granted to authenticated.

3. Chat
- chat_messages: body 1-300 characters, owner or admin can delete, members can read and insert.
- Added to the realtime publication so new messages appear without reloading.

4. Reports
- reports.target_type also accepts 'message'.

5. Episodes
- kind: 'free' (public, links to Spotify) or 'premium' (members only, audio in private storage).
- episode_type, duration_minutes and spotify_url added; audio_path becomes optional for free episodes.
- Visitors (anon) can read free episodes only; members can read premium episodes.
*/

CREATE OR REPLACE FUNCTION public.set_author_name()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.author_name := COALESCE(
    (SELECT display_name FROM public.member_profiles WHERE id = auth.uid()),
    'Miembro'
  );
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.set_author_name() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS forum_topics_set_author ON public.forum_topics;
CREATE TRIGGER forum_topics_set_author BEFORE INSERT ON public.forum_topics
FOR EACH ROW EXECUTE FUNCTION public.set_author_name();

DROP TRIGGER IF EXISTS forum_comments_set_author ON public.forum_comments;
CREATE TRIGGER forum_comments_set_author BEFORE INSERT ON public.forum_comments
FOR EACH ROW EXECUTE FUNCTION public.set_author_name();

GRANT INSERT (topic_id, body) ON public.forum_comments TO authenticated;

CREATE TABLE IF NOT EXISTS public.chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  author_name text NOT NULL DEFAULT 'Miembro',
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 300),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS chat_messages_created_at_idx ON public.chat_messages (created_at DESC);

ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

DROP TRIGGER IF EXISTS chat_messages_set_author ON public.chat_messages;
CREATE TRIGGER chat_messages_set_author BEFORE INSERT ON public.chat_messages
FOR EACH ROW EXECUTE FUNCTION public.set_author_name();

GRANT SELECT ON public.chat_messages TO authenticated;
GRANT INSERT (body) ON public.chat_messages TO authenticated;
GRANT DELETE ON public.chat_messages TO authenticated;

DROP POLICY IF EXISTS "chat_select_members" ON public.chat_messages;
CREATE POLICY "chat_select_members" ON public.chat_messages
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "chat_insert_own" ON public.chat_messages;
CREATE POLICY "chat_insert_own" ON public.chat_messages
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "chat_delete_own_or_admin" ON public.chat_messages;
CREATE POLICY "chat_delete_own_or_admin" ON public.chat_messages
  FOR DELETE TO authenticated USING (auth.uid() = author_id OR public.is_admin());

ALTER TABLE public.reports DROP CONSTRAINT IF EXISTS reports_target_type_check;
ALTER TABLE public.reports ADD CONSTRAINT reports_target_type_check CHECK (target_type IN ('topic', 'comment', 'message'));

ALTER TABLE public.episodes ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'premium' CHECK (kind IN ('free', 'premium'));
ALTER TABLE public.episodes ADD COLUMN IF NOT EXISTS episode_type text CHECK (episode_type IN ('tertulia', 'debate', 'tema'));
ALTER TABLE public.episodes ADD COLUMN IF NOT EXISTS duration_minutes integer CHECK (duration_minutes > 0);
ALTER TABLE public.episodes ADD COLUMN IF NOT EXISTS spotify_url text CHECK (spotify_url LIKE 'https://open.spotify.com/%');
ALTER TABLE public.episodes ALTER COLUMN audio_path DROP NOT NULL;

ALTER TABLE public.episodes DROP CONSTRAINT IF EXISTS episodes_kind_shape;
ALTER TABLE public.episodes ADD CONSTRAINT episodes_kind_shape CHECK (
  (kind = 'free' AND spotify_url IS NOT NULL AND audio_path IS NULL)
  OR (kind = 'premium' AND audio_path IS NOT NULL AND episode_type IS NOT NULL)
);

GRANT SELECT ON public.episodes TO anon;
GRANT INSERT (title, description, published_at, audio_path, kind, episode_type, duration_minutes, spotify_url) ON public.episodes TO authenticated;
GRANT UPDATE (title, description, published_at, audio_path, kind, episode_type, duration_minutes, spotify_url) ON public.episodes TO authenticated;

DROP POLICY IF EXISTS "episodes_select_members" ON public.episodes;
DROP POLICY IF EXISTS "episodes_select_free_public" ON public.episodes;
CREATE POLICY "episodes_select_free_public" ON public.episodes
  FOR SELECT TO anon, authenticated USING (kind = 'free');

DROP POLICY IF EXISTS "episodes_select_premium_members" ON public.episodes;
CREATE POLICY "episodes_select_premium_members" ON public.episodes
  FOR SELECT TO authenticated USING (kind = 'premium');

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'chat_messages') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'forum_topics') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.forum_topics;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'forum_comments') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.forum_comments;
  END IF;
END $$;
