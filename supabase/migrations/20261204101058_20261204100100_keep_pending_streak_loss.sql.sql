/*
# Keep pending streak loss unresolved

1. Function changed
- `claim_streak()` now returns the pending loss decision before processing any later participation, so a member cannot bypass the required recovery or restart choice by waiting another day.

2. Important notes
- The loss remains shown only until one of the two server-side choices is completed.
- Europe/Madrid date handling and one-claim-per-day behavior remain unchanged.
*/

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
  VALUES (v_member, 0, 0, v_today)
  ON CONFLICT (member_id) DO NOTHING;

  SELECT * INTO v_row FROM public.member_streaks WHERE member_id = v_member FOR UPDATE;

  IF v_row.current_streak = 0 THEN
    UPDATE public.member_streaks
    SET current_streak = 1,
        best_streak = GREATEST(best_streak, 1),
        last_participation_date = v_today,
        updated_at = now()
    WHERE member_id = v_member
    RETURNING * INTO v_row;
    RETURN jsonb_build_object('counted', true, 'current_streak', 1, 'best_streak', v_row.best_streak, 'recoveries_remaining', v_row.recoveries_remaining, 'lost', false, 'unlocked', true);
  END IF;

  IF v_row.lost_streak_days > 0 AND NOT v_row.lost_streak_seen THEN
    RETURN jsonb_build_object('counted', false, 'current_streak', v_row.current_streak, 'best_streak', v_row.best_streak, 'recoveries_remaining', v_row.recoveries_remaining, 'lost', true, 'lost_streak_days', v_row.lost_streak_days, 'unlocked', false);
  END IF;

  IF v_row.last_participation_date = v_today THEN
    RETURN jsonb_build_object('counted', false, 'current_streak', v_row.current_streak, 'best_streak', v_row.best_streak, 'recoveries_remaining', v_row.recoveries_remaining, 'lost', false, 'unlocked', false);
  END IF;

  IF v_row.last_participation_date = v_today - 1 THEN
    UPDATE public.member_streaks
    SET current_streak = current_streak + 1,
        best_streak = GREATEST(best_streak, current_streak + 1),
        last_participation_date = v_today,
        lost_streak_days = 0,
        lost_streak_seen = false,
        updated_at = now()
    WHERE member_id = v_member
    RETURNING * INTO v_row;
    RETURN jsonb_build_object('counted', true, 'current_streak', v_row.current_streak, 'best_streak', v_row.best_streak, 'recoveries_remaining', v_row.recoveries_remaining, 'lost', false, 'unlocked', false);
  END IF;

  IF v_row.recoveries_remaining > 0 AND v_row.current_streak > 0 THEN
    UPDATE public.member_streaks
    SET last_participation_date = v_today,
        lost_streak_days = current_streak,
        lost_streak_seen = false,
        updated_at = now()
    WHERE member_id = v_member
    RETURNING * INTO v_row;
    RETURN jsonb_build_object('counted', true, 'current_streak', v_row.current_streak, 'best_streak', v_row.best_streak, 'recoveries_remaining', v_row.recoveries_remaining, 'lost', true, 'lost_streak_days', v_row.lost_streak_days, 'unlocked', false);
  END IF;

  UPDATE public.member_streaks
  SET current_streak = 1,
      best_streak = GREATEST(best_streak, 1),
      last_participation_date = v_today,
      lost_streak_days = 0,
      lost_streak_seen = false,
      updated_at = now()
  WHERE member_id = v_member
  RETURNING * INTO v_row;

  RETURN jsonb_build_object('counted', true, 'current_streak', v_row.current_streak, 'best_streak', v_row.best_streak, 'recoveries_remaining', v_row.recoveries_remaining, 'lost', false, 'unlocked', false);
END;
$$;
