import { supabase } from '@/lib/supabase';

const SESSION_KEY = 'dqv-analytics-session';

function getSessionId(): string {
  const current = sessionStorage.getItem(SESSION_KEY);
  if (current) return current;
  const next = crypto.randomUUID();
  sessionStorage.setItem(SESSION_KEY, next);
  return next;
}

export async function recordEvent(eventType: 'page_view' | 'podcast_play', path: string, metadata: Record<string, string> = {}): Promise<void> {
  await supabase.from('site_events').insert({ event_type: eventType, path: path.slice(0, 200), session_id: getSessionId(), metadata });
}
