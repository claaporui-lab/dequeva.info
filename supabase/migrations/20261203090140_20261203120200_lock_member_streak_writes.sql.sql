/*
# Lock member streak writes to server functions

1. Security changes
- Remove direct member UPDATE access to `member_streaks`; streak values are server-calculated only.
- Keep authenticated members able to read their own row.
- Add explicit deny policies for INSERT, UPDATE and DELETE so all mutations go through the SECURITY DEFINER functions.

2. Important notes
- `claim_streak()` and `resolve_streak_loss(boolean)` remain the only member mutation paths.
- No user data is deleted or changed by this migration.
*/

DROP POLICY IF EXISTS "update_own_streak" ON public.member_streaks;
DROP POLICY IF EXISTS "insert_own_streak" ON public.member_streaks;
DROP POLICY IF EXISTS "delete_own_streak" ON public.member_streaks;

CREATE POLICY "insert_own_streak" ON public.member_streaks FOR INSERT
TO authenticated
WITH CHECK (false);

CREATE POLICY "update_own_streak" ON public.member_streaks FOR UPDATE
TO authenticated
USING (false)
WITH CHECK (false);

CREATE POLICY "delete_own_streak" ON public.member_streaks FOR DELETE
TO authenticated
USING (false);

REVOKE UPDATE, INSERT, DELETE ON public.member_streaks FROM authenticated;
GRANT SELECT ON public.member_streaks TO authenticated;
