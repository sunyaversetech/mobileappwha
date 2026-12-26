import { AppState, Platform, type AppStateStatus } from 'react-native';
import { QueryClient, focusManager } from '@tanstack/react-query';
import { ApiError } from './errors';

/** Server cache shared by every screen. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 10 * 60_000,
      // Retry network blips and "too many requests" (with the default backoff), never another refusal.
      retry: (count, e) => count < 2 && !(e instanceof ApiError && e.status >= 400 && e.status < 500 && e.status !== 429),
    },
    mutations: { retry: false },
  },
});

/** Refetch stale queries when the app comes back to the foreground. */
export function bindAppFocus() {
  if (Platform.OS === 'web') return () => undefined;
  const sub = AppState.addEventListener('change', (s: AppStateStatus) => focusManager.setFocused(s === 'active'));
  return () => sub.remove();
}
