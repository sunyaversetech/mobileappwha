import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/ui';
import { useApp } from '@/store/AppStore';
import { errorMessage } from '../errors';
import { favoritesApi } from '../services/favorites';

export type SaveKind = 'event' | 'service';

/**
 * Save/unsave one item. Events are saved to the account (`/api/favroite`);
 * businesses are kept on the device, because the backend's saved list can't
 * hold app businesses yet. `initial` is the server's `saved` flag from the card.
 */
export function useSave(id: string, kind: SaveKind, initial = false) {
  const { saved, setSaved, signedIn } = useApp();
  const qc = useQueryClient();
  const toast = useToast();
  const on = saved[id] ?? initial;

  const toggle = async () => {
    const next = !on;
    setSaved(id, next);
    toast(next ? 'Saved to your list' : 'Removed from saved', next ? 'heart' : 'check');
    if (kind !== 'event' || !signedIn) return;
    try {
      const actual = await favoritesApi.toggle(id, 'Event');
      if (actual !== next) setSaved(id, actual);
      qc.invalidateQueries({ queryKey: ['favorites'] });
    } catch (e) {
      setSaved(id, on);
      toast(errorMessage(e), 'alert');
    }
  };

  return { on, toggle };
}

/** The account's saved events. */
export function useSavedEvents() {
  const { signedIn } = useApp();
  return useQuery({ queryKey: ['favorites'], queryFn: favoritesApi.list, select: (d) => d.events.filter(Boolean), enabled: signedIn });
}
