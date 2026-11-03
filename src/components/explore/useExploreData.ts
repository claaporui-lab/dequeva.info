import { useEffect, useState } from 'react';
import { callEdgeFunction } from '@/lib/edgeFunction';

type ExploreState<T> = { data: T | null; error: string; loading: boolean };

export function useExploreData<T>(body: Record<string, unknown>): ExploreState<T> {
  const [state, setState] = useState<ExploreState<T>>({ data: null, error: '', loading: true });
  const key = JSON.stringify(body);

  useEffect(() => {
    let active = true;
    setState({ data: null, error: '', loading: true });
    callEdgeFunction<T>('explora', JSON.parse(key) as Record<string, unknown>)
      .then(data => { if (active) setState({ data, error: '', loading: false }); })
      .catch((err: unknown) => { if (active) setState({ data: null, error: err instanceof Error ? err.message : '', loading: false }); });
    return () => { active = false; };
  }, [key]);

  return state;
}
