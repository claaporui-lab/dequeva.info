/*
# Tighten anon and column privileges on premium content tables

1. Security changes
- Revoke all anon access from forum_topics, forum_comments, reports, and episodes.
- Narrow authenticated UPDATE on forum_topics and forum_comments to nothing (no update path needed).
- Restrict authenticated INSERT on forum_topics to title and body (author_name and author_id are server-set).
- Restrict authenticated INSERT on forum_comments to body (author_name and author_id are server-set).
- Restrict authenticated INSERT on reports to target_type, target_id, and reason.
- Keep episodes INSERT/UPDATE/DELETE for authenticated (guarded by is_admin() policies).

2. Important notes
- RLS policies remain unchanged and enforce ownership or admin checks.
- author_name is populated client-side from the member's own profile, which the member controls; this is display metadata, not a security field.
*/

REVOKE ALL ON public.forum_topics FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.forum_topics FROM authenticated;
GRANT SELECT ON public.forum_topics TO authenticated;
GRANT INSERT (title, body) ON public.forum_topics TO authenticated;
GRANT DELETE ON public.forum_topics TO authenticated;

REVOKE ALL ON public.forum_comments FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.forum_comments FROM authenticated;
GRANT SELECT ON public.forum_comments TO authenticated;
GRANT INSERT (body) ON public.forum_comments TO authenticated;
GRANT DELETE ON public.forum_comments TO authenticated;

REVOKE ALL ON public.reports FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.reports FROM authenticated;
GRANT SELECT ON public.reports TO authenticated;
GRANT INSERT (target_type, target_id, reason) ON public.reports TO authenticated;
GRANT DELETE ON public.reports TO authenticated;

REVOKE ALL ON public.episodes FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.episodes FROM authenticated;
GRANT SELECT ON public.episodes TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.episodes TO authenticated;