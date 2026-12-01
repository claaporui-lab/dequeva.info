/*
# Expand privacy-safe administration metrics

1. Modified Functions
- `get_admin_dashboard_stats` now also reports visited paths, daily community participation, daily podcast plays, and public contributor names.

2. Security
- Keeps the function restricted to authenticated administrators.
- Tightens public event insertion so podcast play events must carry a UUID-shaped episode identifier.

3. Important notes
- All values are calculated from rows actually recorded by the site.
- No email addresses or private account details are returned.
*/

DROP POLICY IF EXISTS "events_insert_public" ON public.site_events;
CREATE POLICY "events_insert_public" ON public.site_events
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    char_length(session_id) BETWEEN 16 AND 200
    AND (
      event_type = 'page_view'
      OR (metadata ->> 'episode_id') ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$'
    )
  );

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
    'page_views_by_path', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('date', path, 'visits', visits) ORDER BY visits DESC)
      FROM (
        SELECT path, count(*) AS visits
        FROM public.site_events
        WHERE event_type = 'page_view'
        GROUP BY path
        ORDER BY visits DESC
        LIMIT 10
      ) paths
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
    'community_evolution', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('date', day, 'visits', actions) ORDER BY day)
      FROM (
        SELECT date_trunc('day', created_at)::date AS day, count(*) AS actions
        FROM (
          SELECT created_at FROM public.forum_topics
          UNION ALL SELECT created_at FROM public.forum_comments
          UNION ALL SELECT created_at FROM public.chat_messages
        ) community_activity
        WHERE created_at >= now() - interval '30 days'
        GROUP BY 1
      ) community_by_day
    ), '[]'::jsonb),
    'podcast_plays_by_day', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('date', day, 'plays', plays) ORDER BY day)
      FROM (
        SELECT date_trunc('day', created_at)::date AS day, count(*) AS plays
        FROM public.site_events
        WHERE event_type = 'podcast_play' AND created_at >= now() - interval '30 days'
        GROUP BY 1
      ) podcast_by_day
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
    'top_contributors', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('author_name', author_name, 'actions', actions) ORDER BY actions DESC)
      FROM (
        SELECT author_name, count(*) AS actions
        FROM (
          SELECT author_name FROM public.forum_topics
          UNION ALL SELECT author_name FROM public.forum_comments
          UNION ALL SELECT author_name FROM public.chat_messages
        ) authors
        WHERE author_name IS NOT NULL AND btrim(author_name) <> ''
        GROUP BY author_name
        ORDER BY actions DESC
        LIMIT 10
      ) contributors
    ), '[]'::jsonb),
    'recent_activity', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('type', type, 'created_at', created_at) ORDER BY created_at DESC)
      FROM (
        SELECT 'Nuevo registro'::text AS type, created_at FROM auth.users
        UNION ALL SELECT 'Nueva publicación'::text, created_at FROM public.forum_topics
        UNION ALL SELECT 'Nuevo comentario'::text, created_at FROM public.forum_comments
        UNION ALL SELECT 'Nuevo mensaje de chat'::text, created_at FROM public.chat_messages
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
