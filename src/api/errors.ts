/** Auth rejection codes every bearer-checked route may answer with. */
export type AuthRejectCode = 'TOKEN_INVALID' | 'ACCOUNT_NOT_FOUND' | 'ACCOUNT_BLOCKED';

/** A failed API call: HTTP status, the server's message and its stable `code`. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string | null;
  readonly meta: Record<string, unknown> | null;

  constructor(message: string, status: number, code: string | null = null, meta: Record<string, unknown> | null = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.meta = meta;
  }

  /** True when the credential itself was refused (not a business rule). */
  get isAuth() {
    return this.code === 'TOKEN_INVALID' || this.code === 'ACCOUNT_NOT_FOUND' || this.code === 'ACCOUNT_BLOCKED';
  }
}

/** Raised when the device can't reach the server at all. */
export class NetworkError extends ApiError {
  constructor(message = 'Can’t reach WHA. Check your connection and try again.') {
    super(message, 0, 'NETWORK');
    this.name = 'NetworkError';
  }
}

const GENERIC = 'Something went wrong. Please try again.';

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null;
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v : null);

/**
 * Reads an error out of any of the backend's response shapes:
 * the mobile envelope `{error:{message,code}}`, the website's `{error:"…"}`,
 * `{error:{message,code}}` (bearer path), `{success:false,code,message}` and `{message}`.
 */
export function parseErrorBody(body: unknown, status: number): ApiError {
  if (!isObj(body)) return new ApiError(str(body) ?? GENERIC, status);
  const meta = isObj(body.meta) ? body.meta : null;
  const err = body.error;
  if (isObj(err)) return new ApiError(str(err.message) ?? GENERIC, status, str(err.code), meta);
  const code = str(body.code);
  return new ApiError(str(err) ?? str(body.message) ?? GENERIC, status, code, meta);
}

/** A message fit to show the person for any thrown value. */
export function errorMessage(e: unknown, fallback = GENERIC): string {
  if (e instanceof ApiError) return e.message;
  if (e instanceof Error && e.message) return e.message;
  return fallback;
}

/** The server's stable error code, when there is one. */
export const errorCode = (e: unknown) => (e instanceof ApiError ? e.code : null);
