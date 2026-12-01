/*
# Tighten public trial and analytics privileges

1. Security changes
- Add explicit deny-by-default policies to `guest_feature_uses`.
- Restrict anonymous chat inserts to body, visitor id, and public display name.
- Remove accidental anonymous access to `agent_questions`; anonymous assistant usage is handled through the trial claim function instead.
- Ensure analytics accepts inserts only through its declared event columns.

2. Important notes
- The public trial RPC remains intentionally callable because visitors need one atomic claim without an account.
- Administrator statistics remain protected by the existing administrator check inside the security-definer function.
*/

DROP POLICY IF EXISTS "guest_uses_select_denied" ON public.guest_feature_uses;
CREATE POLICY "guest_uses_select_denied" ON public.guest_feature_uses FOR SELECT TO anon, authenticated USING (false);
DROP POLICY IF EXISTS "guest_uses_insert_denied" ON public.guest_feature_uses;
CREATE POLICY "guest_uses_insert_denied" ON public.guest_feature_uses FOR INSERT TO anon, authenticated WITH CHECK (false);
DROP POLICY IF EXISTS "guest_uses_update_denied" ON public.guest_feature_uses;
CREATE POLICY "guest_uses_update_denied" ON public.guest_feature_uses FOR UPDATE TO anon, authenticated USING (false) WITH CHECK (false);
DROP POLICY IF EXISTS "guest_uses_delete_denied" ON public.guest_feature_uses;
CREATE POLICY "guest_uses_delete_denied" ON public.guest_feature_uses FOR DELETE TO anon, authenticated USING (false);

REVOKE ALL ON public.chat_messages FROM anon;
GRANT SELECT ON public.chat_messages TO anon;
GRANT INSERT (body, author_name, visitor_id) ON public.chat_messages TO anon;

REVOKE ALL ON public.agent_questions FROM anon;
REVOKE UPDATE, DELETE ON public.agent_questions FROM authenticated;
GRANT SELECT, INSERT ON public.agent_questions TO authenticated;

REVOKE ALL ON public.site_events FROM anon, authenticated;
GRANT INSERT (event_type, path, session_id, metadata) ON public.site_events TO anon, authenticated;
