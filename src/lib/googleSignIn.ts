import { isRunningInExpoGo } from 'expo';
import { Platform } from 'react-native';

type GoogleModule = typeof import('@react-native-google-signin/google-signin');

/** The Web client ID: Google issues the ID token for it, and the backend accepts it. */
const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;

/** Google sign-in can't run here; the message says why, in words for the person. */
export class GoogleUnavailableError extends Error {}

let loaded: GoogleModule | null = null;

/**
 * Loads and configures the native module on first use. Loaded lazily, because it
 * isn't in Expo Go, on the web, or in a build made before it was added, and a
 * top-level import would crash the app there.
 */
function google(): GoogleModule {
  if (loaded) return loaded;
  if (Platform.OS === 'web') throw new GoogleUnavailableError('Google sign-in is available in the WHA app for iPhone and Android.');
  if (isRunningInExpoGo()) throw new GoogleUnavailableError("Google sign-in doesn't work in Expo Go. Use a development build.");
  if (!WEB_CLIENT_ID) throw new GoogleUnavailableError('Google sign-in isn’t set up yet (EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID is missing).');
  let mod: GoogleModule;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mod = require('@react-native-google-signin/google-signin');
  } catch {
    throw new GoogleUnavailableError('Google sign-in needs the latest version of the app. Update the app and try again.');
  }
  mod.GoogleSignin.configure({ webClientId: WEB_CLIENT_ID, iosClientId: IOS_CLIENT_ID });
  loaded = mod;
  return mod;
}

/**
 * Opens Google's account chooser and returns the ID token for the backend,
 * or null when the person closes it.
 */
export async function googleIdToken(): Promise<string | null> {
  const { GoogleSignin, isSuccessResponse, isErrorWithCode, statusCodes } = google();
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const res = await GoogleSignin.signIn();
    if (!isSuccessResponse(res)) return null;
    if (!res.data.idToken) throw new Error('Google didn’t return a sign-in token. Try again.');
    return res.data.idToken;
  } catch (e) {
    if (isErrorWithCode(e)) {
      if (e.code === statusCodes.SIGN_IN_CANCELLED || e.code === statusCodes.IN_PROGRESS) return null;
      if (e.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) throw new GoogleUnavailableError('Google sign-in needs Google Play services on this phone.');
    }
    throw e;
  }
}

/** Forgets the Google account in the app, so the next sign-in shows the chooser again. */
export async function googleSignOut(): Promise<void> {
  try {
    await google().GoogleSignin.signOut();
  } catch {
    // Not available here, or no Google account was signed in.
  }
}
