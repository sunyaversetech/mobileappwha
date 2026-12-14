import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { toCollection, toFeed, toFeedCard, toDeal, type ExploreFilters, type ExploreTab } from '@/data/feed';
import { useApp } from '@/store/AppStore';
import { whatsOnApi, type Place } from '../services/whatsOn';

export const NEAR_ME = 'Near me';
/** A point the person dragged the Choose location map to. */
export const MAP_PIN = 'Pinned spot';

/** Explore looks around a point (the device or a pin) rather than a named city. */
export const isPoint = (city: string) => city === NEAR_ME || city === MAP_PIN;

/** Where Explore looks: the chosen city, or the point for "Near me" and a pinned spot. */
export function usePlace(): Place {
  const { city, coords } = useApp();
  return isPoint(city) && coords ? { lat: coords.lat, lng: coords.lng } : { city: isPoint(city) ? 'Canberra' : city };
}

const placeKey = (p: Place) => (p.city ? `c:${p.city}` : `p:${p.lat?.toFixed(2)},${p.lng?.toFixed(2)}`);

export const whatsOnKeys = {
  all: ['whatsOn'] as const,
  feed: (p: Place, tab: ExploreTab, f: ExploreFilters, q: string) => ['whatsOn', 'feed', placeKey(p), tab, f, q] as const,
  collection: (key: string, p: Place) => ['whatsOn', 'collection', key, placeKey(p)] as const,
};

/** The Explore feed for a tab and filter set, mapped to the design's blocks. */
export function useExploreFeed(tab: ExploreTab, f: ExploreFilters, q = '') {
  const place = usePlace();
  return useQuery({
    queryKey: whatsOnKeys.feed(place, tab, f, q),
    queryFn: () => whatsOnApi.feed({ ...place, tab, lens: f.lens, sort: f.sort, cats: f.cats, free: f.free, in_app: f.inApp, q }),
    select: toFeed,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}

/** Every item in one collection ("Top 10 places to eat"). */
export function useCollection(key: string) {
  const place = usePlace();
  return useQuery({
    queryKey: whatsOnKeys.collection(key, place),
    queryFn: () => whatsOnApi.collection(key, place),
    select: (d) => ({
      collection: toCollection(d.collection),
      items: d.items.flatMap((it) => (it.kind === 'deal' ? [] : [toFeedCard(it)])),
      deals: d.items.flatMap((it) => (it.kind === 'deal' ? [toDeal(it)] : [])),
    }),
    enabled: !!key,
  });
}

/** The 12 shared categories ({key,label}). */
export function useCategories() {
  return useQuery({ queryKey: ['categories'], queryFn: whatsOnApi.categories, select: (d) => d.categories, staleTime: 24 * 60 * 60_000 });
}
