import { useQuery } from '@tanstack/react-query';
import type { LatLng } from './leaflet';
import { useDebounced } from './useDebounced';

/** An address picked from the search, where its pin is. */
export type Place = LatLng & {
  id: string;
  /** Street (or place name) line. */
  title: string;
  /** Suburb, city, state and postcode. */
  sub: string;
  /** The whole address, as it's saved. */
  label: string;
};

/**
 * Address search on OpenStreetMap data through Photon, which allows
 * search-as-you-type (Nominatim's policy doesn't). Point
 * EXPO_PUBLIC_GEOCODER_URL at your own Photon for production traffic.
 */
const GEOCODER_URL = (process.env.EXPO_PUBLIC_GEOCODER_URL || 'https://photon.komoot.io').replace(/\/+$/, '');
/** Australia, so a suburb name doesn't match one overseas. */
const AU_BBOX = '112.9,-43.7,153.7,-10.6';
const MAX_RESULTS = 6;
export const MIN_QUERY = 3;
const DEBOUNCE_MS = 350;

type PhotonProps = Partial<Record<'osm_type' | 'name' | 'housenumber' | 'street' | 'district' | 'locality' | 'city' | 'state' | 'postcode', string>> & { osm_id?: number };
type PhotonFeature = { geometry: { coordinates: [number, number] }; properties: PhotonProps };

const join = (parts: (string | undefined)[]) => [...new Set(parts.map((p) => p?.trim()).filter(Boolean))].join(', ');

function toPlace({ geometry, properties: p }: PhotonFeature): Place | null {
  const [lng, lat] = geometry.coordinates;
  const street = [p.housenumber, p.street].filter(Boolean).join(' ');
  const title = p.name || street || p.locality || p.district || p.city;
  if (!title || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const sub = join([p.name && street ? street : undefined, p.locality ?? p.district, p.city, [p.state, p.postcode].filter(Boolean).join(' ')].filter((s) => s !== title));
  return { id: `${p.osm_type ?? ''}${p.osm_id ?? `${lat},${lng}`}`, title, sub, label: join([title, sub]), lat, lng };
}

/** An address already saved with its pin, shown as picked. */
export const savedPlace = (label: string, at: LatLng | null): Place | null => (label.trim() && at ? { id: 'saved', title: label, sub: '', label, ...at } : null);

export async function searchPlaces(q: string, signal?: AbortSignal): Promise<Place[]> {
  const url = `${GEOCODER_URL}/api/?q=${encodeURIComponent(q)}&limit=${MAX_RESULTS}&lang=en&bbox=${AU_BBOX}`;
  const res = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Address search failed (${res.status})`);
  const body = (await res.json()) as { features?: PhotonFeature[] };
  const seen = new Set<string>();
  return (body.features ?? []).flatMap((f) => {
    const p = toPlace(f);
    if (!p || seen.has(p.label)) return [];
    seen.add(p.label);
    return [p];
  });
}

/** Address suggestions for what's typed, once typing pauses. */
export function usePlaceSearch(text: string) {
  const q = useDebounced(text.trim(), DEBOUNCE_MS);
  const on = q.length >= MIN_QUERY;
  const query = useQuery({
    queryKey: ['places', q],
    queryFn: ({ signal }) => searchPlaces(q, signal),
    enabled: on,
    staleTime: 5 * 60_000,
    placeholderData: (prev) => prev,
    retry: 1,
  });
  // Still waiting on the debounce counts as searching.
  const settling = text.trim() !== q && text.trim().length >= MIN_QUERY;
  return { places: on ? (query.data ?? []) : [], searching: settling || (on && query.isFetching), failed: on && query.isError, searched: on && query.isSuccess && !settling };
}
