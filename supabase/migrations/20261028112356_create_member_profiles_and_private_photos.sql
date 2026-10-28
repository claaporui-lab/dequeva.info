/*
# Create member profiles and private member photos

1. New Tables
- `member_profiles`: one private profile per authenticated member.
- `id`: the profile owner and reference to `auth.users`.
- `display_name`: the editable name shown on the member card.
- `avatar_path`: optional private storage path for the member photo.
- `member_number`: generated member number that members cannot edit.
- `joined_at`: date and time the membership was created.

2. Storage
- Create the private `member-photos` bucket.
- Limit uploads to 2 MB and common image MIME types.
- Store each member's files under their authenticated user ID.

3. Security
- Enable row-level security on `member_profiles`.
- Authenticated members can only read and update their own profile.
- Insert access is limited to authenticated members and ownership is filled from `auth.uid()`.
- Member number and join date are protected with column-level privileges.
- Storage policies allow each member to access only their own folder.

4. Important notes
- No payment fields or payment provider are created.
- The profile is linked to Supabase Auth and is deleted automatically with the auth user.
*/

CREATE TABLE IF NOT EXISTS public.member_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  avatar_path text,
  member_number text NOT NULL UNIQUE DEFAULT ('DQV-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  joined_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.member_profiles ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.member_profiles TO authenticated;
GRANT INSERT (display_name, avatar_path) ON public.member_profiles TO authenticated;
GRANT UPDATE (display_name, avatar_path) ON public.member_profiles TO authenticated;

DROP POLICY IF EXISTS "members_select_own_profile" ON public.member_profiles;
CREATE POLICY "members_select_own_profile" ON public.member_profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "members_insert_own_profile" ON public.member_profiles;
CREATE POLICY "members_insert_own_profile" ON public.member_profiles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "members_update_own_profile" ON public.member_profiles;
CREATE POLICY "members_update_own_profile" ON public.member_profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "members_delete_own_profile" ON public.member_profiles;
CREATE POLICY "members_delete_own_profile" ON public.member_profiles
  FOR DELETE TO authenticated
  USING (false);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('member-photos', 'member-photos', false, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp']::text[])
ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = 2097152, allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']::text[];

DROP POLICY IF EXISTS "members_read_own_photo" ON storage.objects;
CREATE POLICY "members_read_own_photo" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'member-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "members_upload_own_photo" ON storage.objects;
CREATE POLICY "members_upload_own_photo" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'member-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "members_update_own_photo" ON storage.objects;
CREATE POLICY "members_update_own_photo" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'member-photos' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'member-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "members_delete_own_photo" ON storage.objects;
CREATE POLICY "members_delete_own_photo" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'member-photos' AND (storage.foldername(name))[1] = auth.uid()::text);