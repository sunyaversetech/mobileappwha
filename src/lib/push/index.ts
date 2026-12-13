import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { pushTokenApi } from '@/api/services/notifications';
import { colors } from '@/theme';

/**
 * Push notifications through Expo (needs a development build: Expo Go on
 * Android has no push). The backend sends `{ href, notification_id }` with
 * each push. The web build uses `index.web.ts`.
 */

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
});

export type PushData = { href?: string | null; notification_id?: string | null; type?: string | null; related_id?: string | null };

/** The token registered for the signed-in person, so sign-out can remove it. */
let registered: string | null = null;

async function deviceToken(): Promise<string | null> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', { name: 'Updates', importance: AndroidImportance.HIGH, lightColor: colors.accent });
  }
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') ({ status } = await Notifications.requestPermissionsAsync());
  if (status !== 'granted') return null;
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  const { data } = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
  return data;
}

/** Asks to notify (once), then registers this device for the signed-in person. Never throws. */
export async function registerPush(): Promise<void> {
  try {
    const token = await deviceToken();
    if (!token || (Platform.OS !== 'ios' && Platform.OS !== 'android')) return;
    await pushTokenApi.register(token, Platform.OS);
    registered = token;
  } catch {
    // No permission, no project id (Expo Go) or offline: try again next sign-in.
  }
}

/** Stops pushes to this device; call while still signed in. Never throws. */
export async function unregisterPush(): Promise<void> {
  const token = registered;
  registered = null;
  if (token) await pushTokenApi.unregister(token).catch(() => undefined);
}

/** Calls back with each tapped notification's data, including the one that opened the app. */
export function onPushOpened(handle: (data: PushData) => void): () => void {
  let live = true;
  void Notifications.getLastNotificationResponseAsync().then((r) => {
    if (live && r) handle(r.notification.request.content.data as PushData);
  });
  const sub = Notifications.addNotificationResponseReceivedListener((r) => handle(r.notification.request.content.data as PushData));
  const rotate = Notifications.addPushTokenListener(() => {
    if (registered) void registerPush();
  });
  return () => {
    live = false;
    sub.remove();
    rotate.remove();
  };
}
