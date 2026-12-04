/*
# Handle loss of a one-day streak

1. Function changed
- `claim_streak()` now opens the recovery decision for any positive streak, including a one-day streak, when a member returns after missing a day.

2. Important notes
- Recovery and restart behavior remains server-controlled and uses Europe/Madrid dates.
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

  IF v_row.last_participation_date = v_today THEN
    IF v_row.lost_streak_days > 0 AND NOT v_row.lost_streak_seen THEN
      RETURN jsonb_build_object('counted', false, 'current_streak', v_row.current_streak, 'best_streak', v_row.best_streak, 'recoveries_remaining', v_row.recoveries_remaining, 'lost', true, 'lost_streak_days', v_row.lost_streak_days, 'unlocked', false);
    END IF;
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
