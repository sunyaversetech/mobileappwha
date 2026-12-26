import { isRunningInExpoGo } from 'expo';
import { Platform } from 'react-native';

type PasskeyModule = typeof import('react-native-passkey');

/** Passkeys can't be used here; the message says why, in words for the person. */
export class PasskeyUnavailableError extends Error {}

let loaded: PasskeyModule | null = null;

/**
 * Loads the native module on first use. Loaded lazily, because it isn't in
 * Expo Go, on the web, or in a build made before it was added, and a top-level
 * import would crash the app there.
 */
function passkey(): PasskeyModule['Passkey'] {
  if (loaded) return loaded.Passkey;
  if (Platform.OS === 'web') throw new PasskeyUnavailableError('Passkeys are available in the WHA app for iPhone and Android.');
  if (isRunningInExpoGo()) throw new PasskeyUnavailableError("Passkeys don't work in Expo Go. Use a development build.");
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    loaded = require('react-native-passkey') as PasskeyModule;
  } catch {
    throw new PasskeyUnavailableError('Passkeys need the latest version of the app. Update the app and try again.');
  }
  if (!loaded.Passkey.isSupported()) throw new PasskeyUnavailableError('This phone doesn’t support passkeys.');
  return loaded.Passkey;
}

/** Whether to offer passkeys at all on this device and build. */
export function passkeysSupported(): boolean {
  try {
    passkey();
    return true;
  } catch {
    return false;
  }
}

/** How a passkey made on this device shows in the account's list. */
export const passkeyName = () => (Platform.OS === 'ios' ? (Platform.isPad ? 'iPad' : 'iPhone') : 'Android phone');

/** The library rejects with `{ error, message }`; turn that into null (closed) or words. */
function explain(e: unknown): null {
  const code = typeof e === 'object' && e !== null && 'error' in e ? String((e as { error: unknown }).error) : '';
  if (code === 'UserCancelled' || code === 'Aborted' || code === 'Interrupted') return null;
  if (code === 'NoCredentials') throw new PasskeyUnavailableError('There’s no WHA passkey on this phone. Log in another way, then add one in Settings › Privacy & security.');
  if (code === 'CredentialAlreadyExists') throw new PasskeyUnavailableError('This phone already has a passkey for your account.');
  if (code === 'NotSupported') throw new PasskeyUnavailableError('This phone doesn’t support passkeys.');
  if (code === 'NoCreateOption') throw new PasskeyUnavailableError('Turn on a screen lock and a password manager on this phone to use passkeys.');
  if (__DEV__) console.warn('Passkey request failed', e);
  // BadConfiguration and the rest: usually the app isn't linked to WHA's domain in this build.
  throw new PasskeyUnavailableError('Passkeys aren’t working on this phone right now. Use your password instead.');
}

/** Asks the phone to make a passkey from the server's options; null when the person closes the prompt. */
export async function createPasskey(options: Record<string, unknown>): Promise<unknown | null> {
  const p = passkey();
  try {
    return await p.create(options as never);
  } catch (e) {
    return explain(e);
  }
}

/** Asks the phone for a passkey's answer to the server's challenge; null when the person closes the prompt. */
export async function getPasskey(options: Record<string, unknown>): Promise<unknown | null> {
  const p = passkey();
  try {
    return await p.get(options as never);
  } catch (e) {
    return explain(e);
  }
}
