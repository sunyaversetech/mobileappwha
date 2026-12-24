import { API_URL, MOBILE_PREFIX } from './config';
import { ApiError, NetworkError, parseErrorBody, type AuthRejectCode } from './errors';
import { clearTokens, devicePlatform, getDeviceId, getTokens, setTokens } from './tokens';

/**
 * The one HTTP client. It
 * - prefixes relative paths with the mobile API (`/me` → `/api/mobile/v1/me`);
 *   paths that start with `/api/` (the website's routes) are used as they are,
 * - attaches the bearer token and refreshes it before it lapses, or once after
 *   a `TOKEN_INVALID` answer, sharing one refresh between parallel calls,
 * - unwraps the mobile envelope `{data,error,meta}` and turns every error shape
 *   into an `ApiError` with the server's `code`.
 */

export type Query = Record<string, string | number | boolean | null | undefined>;
export type Meta = Record<string, unknown>;
export type ApiResult<T> = { data: T; meta: Meta | null };

export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  query?: Query;
  /** JSON-encoded unless it is FormData. */
  body?: unknown;
  /** `required` fails fast when signed out; `none` never sends the token. Default `optional`. */
  auth?: 'required' | 'optional' | 'none';
  /** Acts for this business on the website's dashboard routes (`X-Business-Id`). */
  businessId?: string | null;
  signal?: AbortSignal;
};

type SessionListener = (reason: AuthRejectCode) => void;
const listeners = new Set<SessionListener>();

/** Called when the stored session can no longer be used (signed out elsewhere, blocked, deleted). */
export function onSessionEnded(fn: SessionListener) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

const REFRESH_EARLY_MS = 30_000;
let refreshing: Promise<string | null> | null = null;

/** Forgets the stored session and tells the app it's over. */
async function endSession(code: AuthRejectCode) {
  await clearTokens();
  listeners.forEach((fn) => fn(code));
}

/** Rotates the refresh token. Resolves to the new access token, or null when the session is over. */
export function refreshSession(): Promise<string | null> {
  refreshing ??= (async () => {
    const tokens = await getTokens();
    if (!tokens) return null;
    try {
      const res = await send<{ accessToken: string; refreshToken: string; expiresIn: number }>('/auth/refresh', {
        method: 'POST',
        auth: 'none',
        body: { refreshToken: tokens.refreshToken, deviceId: await getDeviceId(), platform: devicePlatform },
      });
      await setTokens(res.data);
      return res.data.accessToken;
    } catch (e) {
      if (e instanceof ApiError && e.isAuth) {
        await endSession(e.code as AuthRejectCode);
        return null;
      }
      throw e;
    }
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function accessToken(): Promise<string | null> {
  const tokens = await getTokens();
  if (!tokens) return null;
  if (tokens.expiresAt - Date.now() > REFRESH_EARLY_MS) return tokens.accessToken;
  return refreshSession();
}

function buildUrl(path: string, query?: Query) {
  const full = path.startsWith('/api/') ? path : `${MOBILE_PREFIX}${path}`;
  const qs = query
    ? Object.entries(query)
        .filter(([, v]) => v !== undefined && v !== null && v !== '')
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
        .join('&')
    : '';
  return `${API_URL}${full}${qs ? `?${qs}` : ''}`;
}

const isEnvelope = (b: unknown): b is { data: unknown; error: unknown; meta: Meta | null } =>
  typeof b === 'object' && b !== null && 'data' in b && 'error' in b && 'meta' in b;

async function send<T>(path: string, opts: RequestOptions, token?: string | null): Promise<ApiResult<T>> {
  if (!API_URL) throw new NetworkError('The app isn’t connected to a server yet (EXPO_PUBLIC_API_URL is not set).');
  const headers: Record<string, string> = { Accept: 'application/json' };
  const form = typeof FormData !== 'undefined' && opts.body instanceof FormData;
  if (opts.body !== undefined && !form) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  if (opts.businessId) headers['X-Business-Id'] = opts.businessId;

  let res: Response;
  try {
    res = await fetch(buildUrl(path, opts.query), {
      method: opts.method ?? 'GET',
      headers,
      body: opts.body === undefined ? undefined : form ? (opts.body as FormData) : JSON.stringify(opts.body),
      signal: opts.signal,
    });
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') throw e;
    // People see "Can't reach WHA"; developers see why (an offline phone, a wrong EXPO_PUBLIC_API_URL, or a body fetch can't send).
    if (__DEV__) console.warn(`[api] ${opts.method ?? 'GET'} ${path} failed before reaching the server:`, e);
    throw new NetworkError();
  }

  const text = await res.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }
  if (!res.ok) throw parseErrorBody(body, res.status);
  if (isEnvelope(body)) return { data: body.data as T, meta: body.meta };
  return { data: body as T, meta: null };
}

/** Sends a request and returns `{data, meta}`. */
export async function request<T>(path: string, opts: RequestOptions = {}): Promise<ApiResult<T>> {
  const mode = opts.auth ?? 'optional';
  const token = mode === 'none' ? null : await accessToken();
  if (mode === 'required' && !token) throw new ApiError('Please log in to continue.', 401, 'TOKEN_INVALID');
  try {
    return await send<T>(path, opts, token);
  } catch (e) {
    // One retry with a fresh token when the server says ours went stale.
    if (token && e instanceof ApiError && e.status === 401 && (e.code === 'TOKEN_INVALID' || e.code === null)) {
      const fresh = await refreshSession();
      if (fresh) return send<T>(path, opts, fresh);
    }
    // A deleted or blocked account: a new token won't help, so the session ends here.
    if (token && e instanceof ApiError && (e.code === 'ACCOUNT_NOT_FOUND' || e.code === 'ACCOUNT_BLOCKED')) await endSession(e.code);
    throw e;
  }
}

const call =
  (method: NonNullable<RequestOptions['method']>) =>
  <T>(path: string, body?: unknown, opts: Omit<RequestOptions, 'method' | 'body'> = {}) =>
    request<T>(path, { ...opts, method, body }).then((r) => r.data);

/** Shorthands that return only `data`. Use `request` when `meta` is needed. */
export const api = {
  get: <T>(path: string, query?: Query, opts: Omit<RequestOptions, 'method' | 'query'> = {}) =>
    request<T>(path, { ...opts, query }).then((r) => r.data),
  post: call('POST'),
  put: call('PUT'),
  patch: call('PATCH'),
  del: call('DELETE'),
};
