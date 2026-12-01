/*
# Public trial actions and admin activity metrics

1. New Tables
- `guest_feature_uses`: records one free trial claim per browser visitor and feature.
  - `visitor_key` (text, browser-generated trial identifier)
  - `feature` (text, one of the supported trial actions)
  - `used_at` (timestamp of the claim)
- `site_events`: records real page views and podcast plays from this web app.
  - `event_type` (page_view or podcast_play)
  - `path` (page or section path)
  - `session_id` (browser visit identifier)
  - `metadata` (event-specific data such as an episode id)
  - `created_at` (timestamp)

2. Modified Tables
- `forum_topics`, `forum_comments`, and `chat_messages`: allow an unauthenticated visitor identifier and nullable authenticated author id so a visitor can publish one trial action.
- `episodes`: expose the episode catalogue to visitors while keeping premium audio in private storage.

3. Functions
- `claim_guest_feature_use`: atomically claims a visitor's one free use for a feature.
- `get_admin_dashboard_stats`: returns privacy-safe aggregate metrics for the administrator only.

4. Security
- Row-level security is enabled on both new tables.
- Visitors can insert only trial event records and can never read the analytics table directly.
- Trial claims are available only through the atomic function; the usage table is not directly readable or writable by browser roles.
- Public forum and chat rows are readable; visitor writes require a visitor identifier and cannot set an authenticated author id.
- Admin metrics are available only to authenticated administrators.
- No payment, subscription, or billing data is added or changed.

5. Important notes
- Anonymous visitor limits are tied to a browser-generated identifier because visitors do not have accounts. Authenticated launch members are not limited.
- Visit and play statistics begin when this change is deployed; no historical values are invented.
*/

CREATE TABLE IF NOT EXISTS public.guest_feature_uses (
  visitor_key text NOT NULL CHECK (char_length(visitor_key) BETWEEN 16 AND 200),
  feature text NOT NULL CHECK (feature IN ('assistant', 'chat', 'forum', 'explora-books', 'explora-countries', 'explora-quakes', 'explora-sports', 'podcast')),
  used_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (visitor_key, feature)
);

ALTER TABLE public.guest_feature_uses ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.guest_feature_uses FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.claim_guest_feature_use(p_visitor_key text, p_feature text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_visitor_key IS NULL OR char_length(p_visitor_key) < 16 OR char_length(p_visitor_key) > 200 THEN
    RETURN false;
  END IF;

  IF p_feature NOT IN ('assistant', 'chat', 'forum', 'explora-books', 'explora-countries', 'explora-quakes', 'explora-sports', 'podcast') THEN
    RETURN false;
  END IF;

  INSERT INTO public.guest_feature_uses (visitor_key, feature)
  VALUES (p_visitor_key, p_feature)
  ON CONFLICT (visitor_key, feature) DO NOTHING;

  RETURN FOUND;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.claim_guest_feature_use(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_guest_feature_use(text, text) TO anon, authenticated;

ALTER TABLE public.forum_topics ALTER COLUMN author_id DROP NOT NULL;
ALTER TABLE public.forum_comments ALTER COLUMN author_id DROP NOT NULL;
ALTER TABLE public.chat_messages ALTER COLUMN author_id DROP NOT NULL;

ALTER TABLE public.forum_topics ADD COLUMN IF NOT EXISTS visitor_id text;
ALTER TABLE public.forum_comments ADD COLUMN IF NOT EXISTS visitor_id text;
ALTER TABLE public.chat_messages ADD COLUMN IF NOT EXISTS visitor_id text;

CREATE OR REPLACE FUNCTION public.set_author_name()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.author_name := CASE
    WHEN auth.uid() IS NULL THEN COALESCE(NULLIF(NEW.author_name, ''), 'Visitante')
    ELSE COALESCE((SELECT display_name FROM public.member_profiles WHERE id = auth.uid()), 'Miembro')
  END;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.set_author_name() FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.forum_topics TO anon;
GRANT INSERT (title, body, author_name, visitor_id) ON public.forum_topics TO anon;
GRANT SELECT ON public.forum_comments TO anon;
GRANT INSERT (topic_id, body, author_name, visitor_id) ON public.forum_comments TO anon;
GRANT INSERT (topic_id, body) ON public.forum_comments TO authenticated;
GRANT SELECT, INSERT ON public.chat_messages TO anon;
GRANT INSERT (body, author_name, visitor_id) ON public.chat_messages TO anon;

DROP POLICY IF EXISTS "topics_select_public" ON public.forum_topics;
CREATE POLICY "topics_select_public" ON public.forum_topics
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "topics_insert_guest_trial" ON public.forum_topics;
CREATE POLICY "topics_insert_guest_trial" ON public.forum_topics
  FOR INSERT TO anon
  WITH CHECK (auth.uid() IS NULL AND author_id IS NULL AND visitor_id IS NOT NULL);

DROP POLICY IF EXISTS "comments_select_public" ON public.forum_comments;
CREATE POLICY "comments_select_public" ON public.forum_comments
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "comments_insert_guest_trial" ON public.forum_comments;
CREATE POLICY "comments_insert_guest_trial" ON public.forum_comments
  FOR INSERT TO anon
  WITH CHECK (auth.uid() IS NULL AND author_id IS NULL AND visitor_id IS NOT NULL);

DROP POLICY IF EXISTS "chat_select_public" ON public.chat_messages;
CREATE POLICY "chat_select_public" ON public.chat_messages
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "chat_insert_guest_trial" ON public.chat_messages;
CREATE POLICY "chat_insert_guest_trial" ON public.chat_messages
  FOR INSERT TO anon
  WITH CHECK (auth.uid() IS NULL AND author_id IS NULL AND visitor_id IS NOT NULL);

DROP POLICY IF EXISTS "episodes_select_free_public" ON public.episodes;
CREATE POLICY "episodes_select_catalog_public" ON public.episodes
  FOR SELECT TO anon USING (true);

CREATE TABLE IF NOT EXISTS public.site_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL CHECK (event_type IN ('page_view', 'podcast_play')),
  path text NOT NULL CHECK (char_length(path) BETWEEN 1 AND 200),
  session_id text NOT NULL CHECK (char_length(session_id) BETWEEN 16 AND 200),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS site_events_type_created_idx ON public.site_events (event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS site_events_session_created_idx ON public.site_events (session_id, created_at DESC);

ALTER TABLE public.site_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.site_events FROM anon, authenticated;
GRANT INSERT (event_type, path, session_id, metadata) ON public.site_events TO anon, authenticated;

DROP POLICY IF EXISTS "events_insert_public" ON public.site_events;
CREATE POLICY "events_insert_public" ON public.site_events
  FOR INSERT TO anon, authenticated
  WITH CHECK (char_length(session_id) BETWEEN 16 AND 200);

CREATE OR REPLACE FUNCTION public.get_admin_dashboard_stats()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result jsonb;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  SELECT jsonb_build_object(
    'total_users', (SELECT count(*) FROM auth.users),
    'active_users', (SELECT count(*) FROM auth.users WHERE last_sign_in_at >= now() - interval '30 days'),
    'subscriptions', (SELECT count(*) FROM auth.users),
    'new_registrations_30d', (SELECT count(*) FROM auth.users WHERE created_at >= now() - interval '30 days'),
    'total_visits', (SELECT count(*) FROM public.site_events WHERE event_type = 'page_view'),
    'unique_visitors', (SELECT count(DISTINCT session_id) FROM public.site_events WHERE event_type = 'page_view'),
    'forum_topics', (SELECT count(*) FROM public.forum_topics),
    'forum_comments', (SELECT count(*) FROM public.forum_comments),
    'chat_messages', (SELECT count(*) FROM public.chat_messages),
    'assistant_questions', (SELECT count(*) FROM public.agent_questions),
    'podcast_plays', (SELECT count(*) FROM public.site_events WHERE event_type = 'podcast_play'),
    'page_views_by_day', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('date', day, 'visits', visits) ORDER BY day)
      FROM (
        SELECT date_trunc('day', created_at)::date AS day, count(*) AS visits
        FROM public.site_events
        WHERE event_type = 'page_view' AND created_at >= now() - interval '30 days'
        GROUP BY 1
      ) daily
    ), '[]'::jsonb),
    'subscription_evolution', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('date', day, 'registrations', registrations) ORDER BY day)
      FROM (
        SELECT date_trunc('day', created_at)::date AS day, count(*) AS registrations
        FROM auth.users
        WHERE created_at >= now() - interval '30 days'
        GROUP BY 1
      ) registrations_by_day
    ), '[]'::jsonb),
    'podcast_plays_by_episode', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('episode_id', episode_id, 'title', title, 'plays', plays) ORDER BY plays DESC)
      FROM (
        SELECT (metadata ->> 'episode_id')::uuid AS episode_id, max(e.title) AS title, count(*) AS plays
        FROM public.site_events events
        LEFT JOIN public.episodes e ON e.id = (events.metadata ->> 'episode_id')::uuid
        WHERE events.event_type = 'podcast_play' AND events.metadata ? 'episode_id'
        GROUP BY (metadata ->> 'episode_id')::uuid
      ) episode_counts
    ), '[]'::jsonb),
    'recent_activity', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('type', type, 'created_at', created_at) ORDER BY created_at DESC)
      FROM (
        SELECT 'Nuevo registro'::text AS type, created_at FROM auth.users
        UNION ALL
        SELECT 'Nueva publicación'::text, created_at FROM public.forum_topics
        UNION ALL
        SELECT 'Nuevo comentario'::text, created_at FROM public.forum_comments
        UNION ALL
        SELECT 'Nuevo mensaje de chat'::text, created_at FROM public.chat_messages
        ORDER BY created_at DESC
        LIMIT 20
      ) activity
    ), '[]'::jsonb)
  ) INTO result;

  RETURN result;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_admin_dashboard_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_admin_dashboard_stats() TO authenticated;
