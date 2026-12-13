import { api } from '../client';
import type { ApiEvent } from './events';

/** Saved items — the website's `/api/favroite` route (sic), which accepts the bearer token. */

export type FavoriteType = 'Event' | 'Deal' | 'Service';

/** A saved event: the whole event, as `/api/event/single-event/:slug` returns it. */
export type SavedEvent = ApiEvent;

export type Favorites = { events: SavedEvent[]; deals: unknown[]; services: unknown[]; business: unknown[] };

export const favoritesApi = {
  list: () => api.get<{ data: Favorites }>('/api/favroite', undefined, { auth: 'required' }).then((r) => r.data),
  /** The server flips the saved state; resolves to the new state. */
  toggle: (item_id: string, item_type: FavoriteType) =>
    api.post<{ is_favorited: boolean }>('/api/favroite', { item_id, item_type }, { auth: 'required' }).then((r) => r.is_favorited),
};
