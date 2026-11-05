import { supabase } from '@/lib/supabase';
import { ApiRequestError } from '@/lib/apiRequest';

export async function callEdgeFunction<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    const response = (error as { context?: Response }).context;
    const payload = typeof response?.json === 'function' ? await response.json().catch(() => null) : null;
    const detail = [response?.status, payload?.detail ?? payload?.error ?? error.message].filter(Boolean).join(' · ');
    console.error('Función', name, detail);
    throw new ApiRequestError(response?.status ?? null, detail);
  }
  if (!data || typeof data !== 'object') throw new ApiRequestError(null, 'Respuesta no válida del servidor');
  return data as T;
}
