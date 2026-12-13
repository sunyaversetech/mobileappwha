import { api, request } from '../client';

/** What's On (Explore) feed — `/api/mobile/v1/whats-on`. Public; the token adds `saved`. */

export type SignalKind = 'live' | 'hot' | 'info';
export type Signal = { kind: SignalKind; code: string; text: string };

export type EventCard = {
  kind: 'event';
  id: string;
  slug: string | null;
  title: string;
  image: string | null;
  category: string;
  category_label: string;
  type: string;
  starts_at: string;
  ends_at: string;
  timezone: string;
  local_date: string;
  local_time: string | null;
  end_date: string;
  all_day: boolean;
  time_text: string;
  place: string | null;
  area: string | null;
  location_tba: boolean;
  lat: number | null;
  lng: number | null;
  distance_km: number | null;
  ticketing: 'paid' | 'registration' | 'external' | 'free';
  price_from: number | null;
  free: boolean;
  in_app: boolean;
  ticket_link: string | null;
  organiser: { id: string; name: string; slug: string | null } | null;
  sponsored: boolean;
  stats: { going: number | null; tickets_left: number | null; saves_week: number; sold_week: number };
  signal: Signal;
  signal2: { code: string; text: string } | null;
  saved: boolean;
};

export type ServiceCard = {
  kind: 'service';
  /** The business id. */
  id: string;
  slug: string | null;
  title: string;
  image: string | null;
  category: string;
  category_label: string;
  categories: string[];
  type: string;
  meta: string;
  area: string | null;
  mode: 'venue' | 'mobile';
  comes_to_you: boolean;
  lat: number | null;
  lng: number | null;
  distance_km: number | null;
  rating: number | null;
  reviews: number;
  price_from: number | null;
  listed: boolean;
  booking_link: string | null;
  in_app: boolean;
  paused: boolean;
  is_new: boolean;
  went_live_at: string | null;
  sponsored: boolean;
  deal: { id: string; title: string; text: string; discount_percentage: number | null; ends_at: string } | null;
  stats: { bookings_today: number; saves_week: number };
  signal: Signal;
  signal2: { code: string; text: string } | null;
  saved: boolean;
};

export type DealCard = {
  kind: 'deal';
  id: string;
  slug: string | null;
  title: string;
  image: string | null;
  business: { id: string; name: string; slug: string | null; image: string | null };
  area: string | null;
  distance_km: number | null;
  discount_percentage: number | null;
  price: number | null;
  big: string;
  small: string;
  valid_till: string;
  ends_text: string;
  remaining: number;
};

export type CollectionTile = { key: string; title: string; subtitle: string; image: string | null; icon: string | null; color: string | null; ranked: boolean; count: number };
export type Card = EventCard | ServiceCard;
type Tagged = { tag: string; tag_code: string; pitch: string };

export type ApiFeedBlock =
  | { type: 'featured'; key: string; title: string; items: (Card & Tagged)[] }
  | { type: 'collections'; key: string; title: string; sub: string; items: CollectionTile[] }
  | { type: 'rail'; key: string; title: string; sub: string; items: (Card & { rank?: number })[]; ranked?: boolean }
  | { type: 'day'; key: string; title: string; sub: string; items: Card[] }
  | { type: 'deals'; key: string; title: string; items: DealCard[] }
  | { type: 'top'; key: string; collection: string; eyebrow: string; title: string; count: number; items: (Card & { rank: number })[] };

export type Feed = { blocks: ApiFeedBlock[]; total: number; shown: number; curated: boolean; fallback: boolean };

/** Where to look: a city name, or a point (with an optional city for unpinned items). */
export type Place = { city?: string; lat?: number; lng?: number };

export type FeedParams = Place & {
  tab?: 'all' | 'events' | 'services';
  lens?: 'today' | 'weekend' | 'any';
  sort?: 'rec' | 'soon' | 'near' | 'rate';
  /** Category keys or labels. */
  cats?: string[];
  free?: boolean;
  in_app?: boolean;
  q?: string;
  radius_km?: number;
};

/** The viewer's time zone, for "today" and "this weekend". */
export const deviceTimeZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
};

const toQuery = (p: FeedParams) => ({
  city: p.city,
  lat: p.lat,
  lng: p.lng,
  tz: deviceTimeZone(),
  radius_km: p.radius_km,
  tab: p.tab,
  lens: p.lens,
  sort: p.sort,
  cats: p.cats?.length ? p.cats.join(',') : undefined,
  free: p.free || undefined,
  in_app: p.in_app || undefined,
  q: p.q?.trim() || undefined,
});

export const whatsOnApi = {
  feed: (p: FeedParams) => api.get<Feed>('/whats-on', toQuery(p)),
  more: (p: FeedParams & { list?: 'events' | 'services' | 'sorted'; offset: number; limit?: number }) =>
    api.get<{ items: Card[]; total: number; next_offset: number | null }>('/whats-on/more', { ...toQuery(p), list: p.list, offset: p.offset, limit: p.limit }),
  collection: (key: string, place: Place) =>
    request<{ collection: CollectionTile; items: (Card | DealCard)[] }>(`/whats-on/collections/${encodeURIComponent(key)}`, { query: toQuery(place) }).then((r) => r.data),
  categories: () => api.get<{ categories: { key: string; label: string }[] }>('/categories'),
};
