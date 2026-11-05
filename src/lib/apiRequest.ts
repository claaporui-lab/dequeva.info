export class ApiRequestError extends Error {
  constructor(public status: number | null, public detail: string) {
    super(detail);
  }
}

export function toApiRequestError(err: unknown): ApiRequestError {
  if (err instanceof ApiRequestError) return err;
  return new ApiRequestError(null, err instanceof Error ? err.message : 'Error desconocido');
}

export async function requestJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Error de red';
    console.error('Petición fallida', url, detail);
    throw new ApiRequestError(null, detail);
  }
  if (!response.ok) {
    const detail = `Código ${response.status} ${response.statusText}`.trim();
    console.error('Petición fallida', url, detail);
    throw new ApiRequestError(response.status, detail);
  }
  try {
    return await response.json() as T;
  } catch {
    const detail = 'La respuesta no es JSON válido';
    console.error('Petición fallida', url, detail);
    throw new ApiRequestError(response.status, detail);
  }
}
