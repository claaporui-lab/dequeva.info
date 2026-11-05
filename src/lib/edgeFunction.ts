import { supabase } from '@/lib/supabase';

export async function callEdgeFunction<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    const response = (error as { context?: Response }).context;
    const payload = typeof response?.json === 'function' ? await response.json().catch(() => null) : null;
    throw new Error(typeof payload?.error === 'string' ? payload.error : 'El servicio no está disponible ahora mismo.');
  }
  if (!data || typeof data !== 'object') throw new Error('Respuesta no válida del servidor.');
  return data as T;
}
