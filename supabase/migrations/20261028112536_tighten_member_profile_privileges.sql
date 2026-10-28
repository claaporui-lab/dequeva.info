/*
# Tighten member profile privileges

1. Security changes
- Remove inherited anonymous access to `member_profiles`.
- Prevent authenticated members from deleting profiles.
- Restrict profile writes to `display_name` and `avatar_path` only.
- Keep `member_number` and `joined_at` read-only for members.

2. Important notes
- Row-level policies remain owner-scoped.
- Profile deletion continues to be managed by the linked auth account and database cascade.
*/

REVOKE ALL ON public.member_profiles FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.member_profiles FROM authenticated;
GRANT SELECT ON public.member_profiles TO authenticated;
GRANT INSERT (display_name, avatar_path) ON public.member_profiles TO authenticated;
GRANT UPDATE (display_name, avatar_path) ON public.member_profiles TO authenticated;