/*
# Premium forum, reports, and episodes with admin controls

1. New Tables
- `forum_topics`: member-created discussion topics with title and body.
  - id, author_id (defaults to auth.uid()), author_name, title, body, comment_count, created_at.
- `forum_comments`: replies to topics, shown in realtime.
  - id, topic_id, author_id, author_name, body, created_at.
- `reports`: member reports of topics or comments for admin review.
  - id, reporter_id, target_type ('topic'|'comment'), target_id, reason, created_at.
- `episodes`: premium audio episodes uploaded by the admin.
  - id, title, description, published_at, audio_path, created_at.

2. Functions
- `is_admin()`: SECURITY DEFINER helper that returns true when the signed-in user's email is the configured admin address. Used by RLS policies and app code.
- `increment_topic_comments()` / `decrement_topic_comments()`: triggers keeping `forum_topics.comment_count` accurate.

3. Storage
- Create private `episode-audio` bucket for premium episode audio (50 MB limit, audio MIME types).
- Admin can upload/delete; members can read via signed URLs.

4. Security
- Enable RLS on all new tables.
- Forum topics and comments are shared among all authenticated members (readable by every member); writes are owner-scoped or admin.
- Owners can delete their own topics/comments; the admin can delete anyone's.
- Reports are insertable by any authenticated member, readable and deletable only by the admin.
- Episodes are readable by all authenticated members; create, update, and delete are admin-only.
- Storage policies scope episode audio by admin for writes and authenticated for reads.

5. Important notes
- The admin email is claudia.apolo.ar@gmail.com and is hardcoded inside is_admin(); no user-supplied role column is trusted.
- No payment data is stored.
*/

CREATE TABLE IF NOT EXISTS public.forum_topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  author_name text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  comment_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.forum_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id uuid NOT NULL REFERENCES public.forum_topics(id) ON DELETE CASCADE,
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  author_name text NOT NULL,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  target_type text NOT NULL CHECK (target_type IN ('topic', 'comment')),
  target_id uuid NOT NULL,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (reporter_id, target_type, target_id)
);

CREATE TABLE IF NOT EXISTS public.episodes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  published_at date NOT NULL DEFAULT now(),
  audio_path text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.forum_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forum_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.episodes ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.users
    WHERE id = auth.uid() AND lower(email) = lower('claudia.apolo.ar@gmail.com')
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

CREATE OR REPLACE FUNCTION public.adjust_topic_comment_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.forum_topics SET comment_count = comment_count + 1 WHERE id = NEW.topic_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.forum_topics SET comment_count = comment_count - 1 WHERE id = OLD.topic_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.adjust_topic_comment_count() FROM PUBLIC, anon;

DROP TRIGGER IF EXISTS forum_comment_inserted ON public.forum_comments;
CREATE TRIGGER forum_comment_inserted AFTER INSERT ON public.forum_comments
FOR EACH ROW EXECUTE FUNCTION public.adjust_topic_comment_count();

DROP TRIGGER IF EXISTS forum_comment_deleted ON public.forum_comments;
CREATE TRIGGER forum_comment_deleted AFTER DELETE ON public.forum_comments
FOR EACH ROW EXECUTE FUNCTION public.adjust_topic_comment_count();

GRANT SELECT ON public.forum_topics TO authenticated;
GRANT INSERT (title, body) ON public.forum_topics TO authenticated;
GRANT DELETE ON public.forum_topics TO authenticated;

DROP POLICY IF EXISTS "topics_select_members" ON public.forum_topics;
CREATE POLICY "topics_select_members" ON public.forum_topics
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "topics_insert_own" ON public.forum_topics;
CREATE POLICY "topics_insert_own" ON public.forum_topics
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "topics_delete_own_or_admin" ON public.forum_topics;
CREATE POLICY "topics_delete_own_or_admin" ON public.forum_topics
  FOR DELETE TO authenticated USING (auth.uid() = author_id OR public.is_admin());

GRANT SELECT ON public.forum_comments TO authenticated;
GRANT INSERT (body) ON public.forum_comments TO authenticated;
GRANT DELETE ON public.forum_comments TO authenticated;

DROP POLICY IF EXISTS "comments_select_members" ON public.forum_comments;
CREATE POLICY "comments_select_members" ON public.forum_comments
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "comments_insert_own" ON public.forum_comments;
CREATE POLICY "comments_insert_own" ON public.forum_comments
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "comments_delete_own_or_admin" ON public.forum_comments;
CREATE POLICY "comments_delete_own_or_admin" ON public.forum_comments
  FOR DELETE TO authenticated USING (auth.uid() = author_id OR public.is_admin());

GRANT SELECT ON public.reports TO authenticated;
GRANT INSERT (target_type, target_id, reason) ON public.reports TO authenticated;
GRANT DELETE ON public.reports TO authenticated;

DROP POLICY IF EXISTS "reports_select_admin" ON public.reports;
CREATE POLICY "reports_select_admin" ON public.reports
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "reports_insert_own" ON public.reports;
CREATE POLICY "reports_insert_own" ON public.reports
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = reporter_id);

DROP POLICY IF EXISTS "reports_delete_admin" ON public.reports;
CREATE POLICY "reports_delete_admin" ON public.reports
  FOR DELETE TO authenticated USING (public.is_admin());

GRANT SELECT ON public.episodes TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.episodes TO authenticated;

DROP POLICY IF EXISTS "episodes_select_members" ON public.episodes;
CREATE POLICY "episodes_select_members" ON public.episodes
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "episodes_modify_admin" ON public.episodes;
CREATE POLICY "episodes_modify_admin" ON public.episodes
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "episodes_update_admin" ON public.episodes;
CREATE POLICY "episodes_update_admin" ON public.episodes
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "episodes_delete_admin" ON public.episodes;
CREATE POLICY "episodes_delete_admin" ON public.episodes
  FOR DELETE TO authenticated USING (public.is_admin());

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('episode-audio', 'episode-audio', false, 52428800, ARRAY['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/x-m4a', 'audio/mp4']::text[])
ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = 52428800, allowed_mime_types = ARRAY['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/x-m4a', 'audio/mp4']::text[];

DROP POLICY IF EXISTS "episodes_audio_read_members" ON storage.objects;
CREATE POLICY "episodes_audio_read_members" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'episode-audio');

DROP POLICY IF EXISTS "episodes_audio_write_admin" ON storage.objects;
CREATE POLICY "episodes_audio_write_admin" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'episode-audio' AND public.is_admin());

DROP POLICY IF EXISTS "episodes_audio_update_admin" ON storage.objects;
CREATE POLICY "episodes_audio_update_admin" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'episode-audio' AND public.is_admin())
  WITH CHECK (bucket_id = 'episode-audio' AND public.is_admin());

DROP POLICY IF EXISTS "episodes_audio_delete_admin" ON storage.objects;
CREATE POLICY "episodes_audio_delete_admin" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'episode-audio' AND public.is_admin());