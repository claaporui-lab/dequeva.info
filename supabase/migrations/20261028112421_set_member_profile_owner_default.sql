/*
# Set the member profile owner from the authenticated session

1. Change
- Add an `auth.uid()` default to `member_profiles.id` so the browser never supplies ownership.

2. Security
- Keep profile inserts limited to editable profile columns while PostgreSQL derives the owner from the signed-in session.
*/

ALTER TABLE public.member_profiles
  ALTER COLUMN id SET DEFAULT auth.uid();

REVOKE INSERT ON public.member_profiles FROM authenticated;
GRANT INSERT (display_name, avatar_path) ON public.member_profiles TO authenticated;