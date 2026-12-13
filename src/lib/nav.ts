import { router } from 'expo-router';
import type { CatalogItem } from '@/data/catalog';
import type { TrackSource } from '@/api/services/track';
import type { ItemRef } from '@/data/feed';

/** Open the detail page for any event or service. */
export function openItem(it: CatalogItem) {
  if (it.ev) router.push({ pathname: '/event/[id]', params: { id: it.id } });
  else router.push({ pathname: '/provider/[id]', params: { id: it.id } });
}

/** Open an API item: an event page or a business page (`from` is counted in the business's reports). */
export function openRef(ref: ItemRef, from?: TrackSource) {
  if (ref.kind === 'event') router.push({ pathname: '/event/[id]', params: { id: ref.id } });
  else router.push({ pathname: '/provider/[id]', params: { id: ref.id, from } });
}

/** Go back if possible, otherwise to a fallback route. */
export function backOr(fallback: Parameters<typeof router.replace>[0]) {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
