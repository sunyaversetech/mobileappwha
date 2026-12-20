import { useEffect, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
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
  const point = isPoint(city) && coords ? coords : null;
  const lat = point?.lat;
  const lng = point?.lng;
  // Same object while the place is the same, so it can sit in effect dependencies.
  return useMemo(() => (lat !== undefined && lng !== undefined ? { lat, lng } : { city: isPoint(city) ? 'Canberra' : city }), [city, lat, lng]);
}

const placeKey = (p: Place) => (p.city ? `c:${p.city}` : `p:${p.lat?.toFixed(2)},${p.lng?.toFixed(2)}`);

export const whatsOnKeys = {
  all: ['whatsOn'] as const,
  feed: (p: Place, tab: ExploreTab, f: ExploreFilters, q: string) => ['whatsOn', 'feed', placeKey(p), tab, f, q] as const,
  collection: (key: string, p: Place) => ['whatsOn', 'collection', key, placeKey(p)] as const,
};

const EXPLORE_TABS: ExploreTab[] = ['all', 'events', 'services'];
const FEED_STALE = 60_000;

const feedQuery = (place: Place, tab: ExploreTab, f: ExploreFilters, q: string) => ({
  queryKey: whatsOnKeys.feed(place, tab, f, q),
  queryFn: () => whatsOnApi.feed({ ...place, tab, lens: f.lens, sort: f.sort, cats: f.cats, free: f.free, in_app: f.inApp, q }),
  staleTime: FEED_STALE,
});

/**
 * The Explore feed for a tab and filter set, mapped to the design's blocks.
 * While a new filter loads, the cards on screen stay; a different tab or place
 * never shows the old cards (the screen shows its skeleton instead). Once a tab
 * has loaded, the other tabs load in the background so switching is instant.
 */
export function useExploreFeed(tab: ExploreTab, f: ExploreFilters, q = '') {
  const place = usePlace();
  const qc = useQueryClient();
  const query = useQuery({
    ...feedQuery(place, tab, f, q),
    select: toFeed,
    placeholderData: (prev, prevQuery) => {
      const [, , prevPlace, prevTab] = prevQuery?.queryKey ?? [];
      return prevPlace === placeKey(place) && prevTab === tab ? prev : undefined;
    },
  });
  const loaded = query.isSuccess && !query.isPlaceholderData;
  useEffect(() => {
    if (!loaded) return;
    for (const other of EXPLORE_TABS) if (other !== tab) void qc.prefetchQuery(feedQuery(place, other, f, q));
  }, [loaded, qc, place, tab, f, q]);
  return query;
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
