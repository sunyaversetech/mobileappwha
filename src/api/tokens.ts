import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

/**
 * Token storage. Native builds keep tokens in the Keychain / Keystore via
 * expo-secure-store (never AsyncStorage). The web build has no secure store,
 * so it falls back to localStorage for development only.
 */

export type TokenPair = { accessToken: string; refreshToken: string; /** Epoch ms the access token expires. */ expiresAt: number };

const KEY = 'wha.session';
const DEVICE_KEY = 'wha.device';
const web = Platform.OS === 'web';

async function read(key: string): Promise<string | null> {
  if (web) return typeof localStorage === 'undefined' ? null : localStorage.getItem(key);
  return SecureStore.getItemAsync(key);
}

async function write(key: string, value: string | null): Promise<void> {
  if (web) {
    if (typeof localStorage === 'undefined') return;
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    return;
  }
  if (value === null) await SecureStore.deleteItemAsync(key);
  else await SecureStore.setItemAsync(key, value, { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK });
}

let cache: TokenPair | null | undefined;

/** The stored pair, read once from storage and then kept in memory. */
export async function getTokens(): Promise<TokenPair | null> {
  if (cache !== undefined) return cache;
  try {
    const raw = await read(KEY);
    cache = raw ? (JSON.parse(raw) as TokenPair) : null;
  } catch {
    cache = null;
  }
  return cache;
}

/** Stores a pair from a login/register/refresh answer (`expiresIn` in seconds). */
export async function setTokens(t: { accessToken: string; refreshToken: string; expiresIn: number }): Promise<void> {
  cache = { accessToken: t.accessToken, refreshToken: t.refreshToken, expiresAt: Date.now() + t.expiresIn * 1000 };
  await write(KEY, JSON.stringify(cache));
}

export async function clearTokens(): Promise<void> {
  cache = null;
  await write(KEY, null);
}

let device: string | undefined;

/** A random id for this install, sent with sign-ins so sessions can be told apart. */
export async function getDeviceId(): Promise<string> {
  if (device) return device;
  let id = await read(DEVICE_KEY).catch(() => null);
  if (!id) {
    id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
    await write(DEVICE_KEY, id).catch(() => undefined);
  }
  device = id;
  return id;
}

/** `platform` value the auth routes expect. */
export const devicePlatform = Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web';
