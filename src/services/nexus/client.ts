import { env } from '@/config/env';
import type { NexusErrorBody } from '@/types/nexus.dto';

/**
 * Wrapper HTTP de Nexus. Todas las rutas son relativas a `VITE_NEXUS_API_URL`
 * (que ya incluye `/api`). Inyecta el token del cliente según el flujo:
 * - `sessionToken` (cms1…) → `Authorization: Bearer` (catálogo público / Club Amigos).
 * - `customerSession` (nxs_…) → `x-customer-session` (carrito y perfil BFF).
 * Nunca envía secretos de empresa.
 */

type QueryValue = string | number | boolean | null | undefined | readonly (string | number)[];

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  query?: Record<string, QueryValue>;
  body?: unknown;
  sessionToken?: string | null;
  customerSession?: string | null;
  signal?: AbortSignal;
  timeoutMs?: number;
}

export class NexusApiError extends Error {
  readonly status: number;
  readonly body: NexusErrorBody | null;

  constructor(status: number, message: string, body: NexusErrorBody | null = null) {
    super(message);
    this.name = 'NexusApiError';
    this.status = status;
    this.body = body;
  }
}

const DEFAULT_TIMEOUT = 15_000;

export function buildUrl(path: string, query?: RequestOptions['query']): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const base = env.apiUrl.startsWith('/')
    ? `${window.location.origin}${env.apiUrl}${normalizedPath}`
    : `${env.apiUrl}${normalizedPath}`;
  const url = new URL(base);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === '') continue;
      url.searchParams.set(key, Array.isArray(value) ? value.join(',') : String(value));
    }
  }
  return url.toString();
}

function messageFrom(body: NexusErrorBody | null, status: number): string {
  const raw = body?.message;
  if (Array.isArray(raw)) return raw.join('. ');
  if (typeof raw === 'string' && raw) return raw;
  return `Error ${status} al comunicarse con Nexus`;
}

export async function nexusRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', query, body, sessionToken, customerSession, signal } = options;

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;
  if (customerSession) headers['x-customer-session'] = customerSession;

  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), options.timeoutMs ?? DEFAULT_TIMEOUT);
  const onAbort = () => timeout.abort();
  signal?.addEventListener('abort', onAbort);

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: timeout.signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new NexusApiError(0, 'No pudimos conectarnos. Revisá tu conexión e intentá de nuevo.');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const errorBody = data && typeof data === 'object' ? (data as NexusErrorBody) : null;
    throw new NexusApiError(response.status, messageFrom(errorBody, response.status), errorBody);
  }

  return data as T;
}

/** Acota `limit` a 100 como exige el blueprint (punto 10, regla 2). */
export const clampLimit = (limit: number | undefined, fallback = 24): number =>
  Math.min(100, Math.max(1, Math.floor(limit ?? fallback)));
