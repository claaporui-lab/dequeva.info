/*
# Create member streaks system

1. New Tables
- `member_streaks` (one row per member; row is created lazily on first valid participation)
  - `member_id` (uuid, primary key, references auth.users(id) on delete cascade)
  - `current_streak` (integer, current consecutive-day streak; starts at 1 when a streak begins)
  - `best_streak` (integer, best streak ever reached)
  - `last_participation_date` (date, last participation day in Europe/Madrid)
  - `recoveries_remaining` (integer, default 3, recoveries available in total)
  - `lost_streak_days` (integer, default 0, length of the streak lost on the member's last participation gap, 0 = no pending loss)
  - `lost_streak_seen` (boolean, default false, whether the member already saw the "you lost your streak" window for the last gap)
  - `created_at`, `updated_at` (timestamps)

2. Functions (SECURITY DEFINER, callable only by authenticated)
- `claim_streak()` (returns jsonb): registers one valid participation per Madrid day for the caller.
  - Only counts once per day (Europe/Madrid timezone, server-side).
  - Continuation (yesterday or today already counted) keeps the streak; participating the next day increments it.
  - Gap of one or more missed days: stores the lost streak length in `lost_streak_days`, sets `last_participation_date` to today
    and does NOT change `current_streak` until the member chooses to recover or restart. If recoveries exist and the streak was
    longer than 1, the claim returns `lost: true` so the UI shows the recovery window; the streak resumes only after the choice.
  - Without recoveries (or streak was 1) the streak restarts at 1 automatically.
- `resolve_streak_loss(recover boolean)` (returns void): resolves a pending loss for the caller.
  - `recover = true`: requires `recoveries_remaining > 0`, decrements it, keeps the lost streak length and counts today.
  - `recover = false` (or no recoveries left): restarts the streak at 1 counting today. Marks the loss as seen.
- Both functions run with `search_path = public`, derive the member from `auth.uid()`, and validate values server-side.
  A unique partial index on (member_id, last_participation_date) prevents two concurrent same-day claims from double counting.

3. Security
- Enable RLS on `member_streaks`.
- Members can only read and update their own row. No inserts or deletes via the Data API (rows are created by `claim_streak`).
- Grants: SELECT and column-restricted UPDATE to authenticated; INSERT and DELETE revoked. EXECUTE on both functions granted
  to authenticated only. `service_role` gets full access for server-side code.

4. Important notes
- Streaks are only for members with a session: functions derive the caller from `auth.uid()`, not callable by anon.
- Free trial uses and visitors never touch this table.
- Unlocked streak family characters are derived from `current_streak` and are never lost on gap or restart.
*/

CREATE TABLE IF NOT EXISTS public.member_streaks (
  member_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  current_streak integer NOT NULL DEFAULT 0 CHECK (current_streak >= 0),
  best_streak integer NOT NULL DEFAULT 0 CHECK (best_streak >= 0),
  last_participation_date date,
  recoveries_remaining integer NOT NULL DEFAULT 3 CHECK (recoveries_remaining BETWEEN 0 AND 3),
  lost_streak_days integer NOT NULL DEFAULT 0 CHECK (lost_streak_days >= 0),
  lost_streak_seen boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS member_streaks_member_last_day_key
ON public.member_streaks (member_id, last_participation_date)
WHERE last_participation_date IS NOT NULL;

ALTER TABLE public.member_streaks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_streak" ON public.member_streaks;
CREATE POLICY "select_own_streak" ON public.member_streaks FOR SELECT
TO authenticated
USING (member_id = auth.uid());

DROP POLICY IF EXISTS "update_own_streak" ON public.member_streaks;
CREATE POLICY "update_own_streak" ON public.member_streaks FOR UPDATE
TO authenticated
USING (member_id = auth.uid())
WITH CHECK (member_id = auth.uid());

REVOKE ALL ON public.member_streaks FROM anon;
REVOKE INSERT, DELETE ON public.member_streaks FROM authenticated;
GRANT SELECT, UPDATE ON public.member_streaks TO authenticated;
GRANT UPDATE (current_streak, best_streak, last_participation_date, recoveries_remaining, lost_streak_days, lost_streak_seen) ON public.member_streaks TO authenticated;
GRANT ALL ON public.member_streaks TO service_role;

CREATE OR REPLACE FUNCTION public.claim_streak()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_member uuid := auth.uid();
  v_today date := (now() AT TIME ZONE 'Europe/Madrid')::date;
  v_row public.member_streaks;
BEGIN
  IF v_member IS NULL THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  INSERT INTO public.member_streaks (member_id, current_streak, best_streak, last_participation_date)
  VALUES (v_member, 1, 1, v_today)
  ON CONFLICT (member_id) DO NOTHING;

  SELECT * INTO v_row FROM public.member_streaks WHERE member_id = v_member FOR UPDATE;

  IF v_row.last_participation_date = v_today THEN
    RETURN jsonb_build_object(
      'counted', v_row.current_streak > 0,
      'current_streak', v_row.current_streak,
      'best_streak', v_row.best_streak,
      'recoveries_remaining', v_row.recoveries_remaining,
      'lost', false,
      'unlocked', false
    );
  END IF;

  IF v_row.last_participation_date = v_today - 1 THEN
    UPDATE public.member_streaks
    SET current_streak = current_streak + 1,
        best_streak = GREATEST(best_streak, current_streak + 1),
        last_participation_date = v_today,
        updated_at = now()
    WHERE member_id = v_member
    RETURNING * INTO v_row;
    RETURN jsonb_build_object(
      'counted', true,
      'current_streak', v_row.current_streak,
      'best_streak', v_row.best_streak,
      'recoveries_remaining', v_row.recoveries_remaining,
      'lost', false,
      'unlocked', false
    );
  END IF;

  -- Gap of one or more missed days.
  IF v_row.recoveries_remaining > 0 AND v_row.current_streak > 1 THEN
    UPDATE public.member_streaks
    SET last_participation_date = v_today,
        lost_streak_days = current_streak,
        lost_streak_seen = false,
        updated_at = now()
    WHERE member_id = v_member
    RETURNING * INTO v_row;
    RETURN jsonb_build_object(
      'counted', true,
      'current_streak', v_row.current_streak,
      'best_streak', v_row.best_streak,
      'recoveries_remaining', v_row.recoveries_remaining,
      'lost', true,
      'lost_streak_days', v_row.lost_streak_days,
      'unlocked', false
    );
  END IF;

  -- No recoveries left (or streak was 1): restart at 1 counting today.
  UPDATE public.member_streaks
  SET current_streak = 1,
      best_streak = GREATEST(best_streak, 1),
      last_participation_date = v_today,
      lost_streak_days = 0,
      lost_streak_seen = false,
      updated_at = now()
    WHERE member_id = v_member
  RETURNING * INTO v_row;

  RETURN jsonb_build_object(
    'counted', true,
    'current_streak', v_row.current_streak,
    'best_streak', v_row.best_streak,
    'recoveries_remaining', v_row.recoveries_remaining,
    'lost', false,
    'unlocked', false
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.claim_streak() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_streak() TO authenticated;

CREATE OR REPLACE FUNCTION public.resolve_streak_loss(p_recover boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_member uuid := auth.uid();
  v_today date := (now() AT TIME ZONE 'Europe/Madrid')::date;
  v_row public.member_streaks;
BEGIN
  IF v_member IS NULL THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  SELECT * INTO v_row FROM public.member_streaks WHERE member_id = v_member FOR UPDATE;

  IF v_row.member_id IS NULL OR v_row.lost_streak_seen THEN
    RETURN;
  END IF;

  IF p_recover THEN
    IF v_row.recoveries_remaining <= 0 THEN
      RAISE EXCEPTION 'No recoveries left';
    END IF;
    UPDATE public.member_streaks
    SET current_streak = current_streak + 1,
        best_streak = GREATEST(best_streak, current_streak + 1),
        last_participation_date = v_today,
        recoveries_remaining = recoveries_remaining - 1,
        lost_streak_days = 0,
        lost_streak_seen = true,
        updated_at = now()
    WHERE member_id = v_member;
  ELSE
    UPDATE public.member_streaks
    SET current_streak = 1,
        best_streak = GREATEST(best_streak, 1),
        last_participation_date = v_today,
        lost_streak_days = 0,
        lost_streak_seen = true,
        updated_at = now()
    WHERE member_id = v_member;
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.resolve_streak_loss(boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.resolve_streak_loss(boolean) TO authenticated;
