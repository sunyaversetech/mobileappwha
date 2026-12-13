import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/ui';
import type { SavedPlace } from '@/data/feed';
import { useApp } from '@/store/AppStore';
import { errorMessage } from '../errors';
import { favoritesApi } from '../services/favorites';

export type SaveKind = 'event' | 'service';

export const savedKeys = { all: ['favorites'] as const };

/** The account's saved events. */
export function useSavedEvents() {
  const { signedIn } = useApp();
  return useQuery({ queryKey: savedKeys.all, queryFn: favoritesApi.list, select: (d) => d.events.filter(Boolean), enabled: signedIn });
}

/**
 * Save/unsave one item. Events are saved to the account (`/api/favroite`);
 * businesses are kept on the device with their `place` card, because the
 * backend's saved list can't hold app businesses yet. `initial` is the
 * server's `saved` flag from a feed card.
 */
export function useSave(id: string, kind: SaveKind, initial = false, place?: SavedPlace) {
  const { saved, setSaved, signedIn } = useApp();
  const events = useSavedEvents();
  const qc = useQueryClient();
  const toast = useToast();
  const onServer = kind === 'event' && events.data ? events.data.some((e) => e._id === id) : undefined;
  const on = saved[id] ?? onServer ?? initial;

  const toggle = async () => {
    const next = !on;
    setSaved(id, next, place);
    toast(next ? 'Saved to your list' : 'Removed from saved', next ? 'heart' : 'check');
    if (kind !== 'event' || !signedIn) return;
    try {
      const actual = await favoritesApi.toggle(id, 'Event');
      if (actual !== next) setSaved(id, actual);
      void qc.invalidateQueries({ queryKey: savedKeys.all });
    } catch (e) {
      setSaved(id, on, place);
      toast(errorMessage(e), 'alert');
    }
  };

  return { on, toggle };
}
