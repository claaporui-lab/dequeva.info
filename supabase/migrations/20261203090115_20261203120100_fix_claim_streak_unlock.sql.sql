/*
# Fix claim_streak first-unlock signal

1. Functions changed
- `claim_streak()`: now creates the member's row with `current_streak = 0` and detects the first counted participation
  (row created today with streak 0) to return `unlocked: true`, which the UI uses to show the unlock window exactly once.
  The "already participated today" branch now also re-reports a pending, not-yet-seen streak loss (`lost: true`) so the
  recovery window reopens if the member participates again before choosing.
- `resolve_streak_loss(boolean)` unchanged.

2. Security
- Same as before: functions are SECURITY DEFINER, search_path pinned to public, EXECUTE granted to authenticated only.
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

  -- First valid participation ever: start the streak at 1 and signal the unlock.
  IF v_row.current_streak = 0 THEN
    UPDATE public.member_streaks
    SET current_streak = 1,
        best_streak = GREATEST(best_streak, 1),
        last_participation_date = v_today,
        updated_at = now()
    WHERE member_id = v_member
    RETURNING * INTO v_row;
    RETURN jsonb_build_object(
      'counted', true,
      'current_streak', 1,
      'best_streak', v_row.best_streak,
      'recoveries_remaining', v_row.recoveries_remaining,
      'lost', false,
      'unlocked', true
    );
  END IF;

  IF v_row.last_participation_date = v_today THEN
    -- Already counted today; reopen the pending loss window if it was not resolved yet.
    IF v_row.lost_streak_days > 0 AND NOT v_row.lost_streak_seen THEN
      RETURN jsonb_build_object(
        'counted', false,
        'current_streak', v_row.current_streak,
        'best_streak', v_row.best_streak,
        'recoveries_remaining', v_row.recoveries_remaining,
        'lost', true,
        'lost_streak_days', v_row.lost_streak_days,
        'unlocked', false
      );
    END IF;
    RETURN jsonb_build_object(
      'counted', false,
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
