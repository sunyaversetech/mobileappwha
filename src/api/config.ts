/**
 * Where the WHA backend lives. Set `EXPO_PUBLIC_API_URL` in `.env` (see
 * `.env.example`); it is inlined at build time, so restart Metro after changing it.
 */
const raw = process.env.EXPO_PUBLIC_API_URL ?? '';

/** Backend origin without a trailing slash, e.g. `https://wha.example.com`. */
export const API_URL = raw.replace(/\/+$/, '');

/** Prefix of the app's own bearer-token API. */
export const MOBILE_PREFIX = '/api/mobile/v1';

/** Deep-link scheme the backend redirects to (invites, Stripe returns). */
export const APP_SCHEME = 'whamobile';

/** True once a backend URL has been configured. */
export const hasApi = API_URL.length > 0;
