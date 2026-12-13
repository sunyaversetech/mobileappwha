import { api } from '../client';

/** Saved items — the website's `/api/favroite` route (sic), which accepts the bearer token. */

export type FavoriteType = 'Event' | 'Deal' | 'Service';

/** Raw saved event as the website stores it (only the fields the app reads). */
export type SavedEvent = {
  _id: string;
  title: string;
  image?: string;
  venue?: string;
  location?: string;
  city?: string;
  category?: string;
  price_category?: 'registration' | 'paid' | 'external';
  options?: { price?: number | null }[];
  dateRange?: { from: string; to: string };
  startTime?: string;
};

export type Favorites = { events: SavedEvent[]; deals: unknown[]; services: unknown[]; business: unknown[] };

export const favoritesApi = {
  list: () => api.get<{ data: Favorites }>('/api/favroite', undefined, { auth: 'required' }).then((r) => r.data),
  /** The server flips the saved state; resolves to the new state. */
  toggle: (item_id: string, item_type: FavoriteType) =>
    api.post<{ is_favorited: boolean }>('/api/favroite', { item_id, item_type }, { auth: 'required' }).then((r) => r.is_favorited),
};
