import { supabase } from '@/lib/supabase';

export type GuestFeature = 'assistant' | 'chat' | 'forum' | 'explora-books' | 'explora-countries' | 'explora-quakes' | 'explora-sports' | 'podcast';

const VISITOR_KEY = 'dqv-visitor-key';

export function getVisitorKey(): string {
  const current = localStorage.getItem(VISITOR_KEY);
  if (current) return current;
  const next = crypto.randomUUID();
  localStorage.setItem(VISITOR_KEY, next);
  return next;
}

export async function claimGuestUse(feature: GuestFeature): Promise<boolean> {
  const { data, error } = await supabase.rpc('claim_guest_feature_use', {
    p_visitor_key: getVisitorKey(),
    p_feature: feature,
  });
  return !error && data === true;
}
