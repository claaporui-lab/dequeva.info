import { supabase } from '@/lib/supabase';

export type MemberStreak = {
  member_id: string;
  current_streak: number;
  best_streak: number;
  last_participation_date: string | null;
  recoveries_remaining: number;
  lost_streak_days: number;
  lost_streak_seen: boolean;
};

export type StreakClaim = {
  counted: boolean;
  current_streak: number;
  best_streak: number;
  recoveries_remaining: number;
  lost: boolean;
  lost_streak_days?: number;
  unlocked: boolean;
};

const STREAK_FIELDS = 'member_id, current_streak, best_streak, last_participation_date, recoveries_remaining, lost_streak_days, lost_streak_seen';

export async function loadMemberStreak(): Promise<MemberStreak | null> {
  const { data, error } = await supabase.from('member_streaks').select(STREAK_FIELDS).maybeSingle();
  if (error || !data) return null;
  return data as MemberStreak;
}

export async function claimMemberStreak(): Promise<StreakClaim> {
  const { data, error } = await supabase.rpc('claim_streak');
  if (error || !data || typeof data !== 'object') throw new Error('No se ha podido actualizar la racha.');
  return data as StreakClaim;
}

export async function resolveStreakLoss(recover: boolean): Promise<void> {
  const { error } = await supabase.rpc('resolve_streak_loss', { p_recover: recover });
  if (error) throw new Error('No se ha podido resolver la racha.');
}
