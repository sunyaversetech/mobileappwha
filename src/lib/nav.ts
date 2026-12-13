import { router } from 'expo-router';
import type { CatalogItem } from '@/data/catalog';
import type { ItemRef } from '@/data/feed';

/** Open the detail page for any event or service. */
export function openItem(it: CatalogItem) {
  if (it.ev) router.push({ pathname: '/event/[id]', params: { id: it.id } });
  else router.push({ pathname: '/provider/[id]', params: { id: it.id } });
}

/** Open an API item: an event page or a business page. */
export function openRef(ref: ItemRef) {
  if (ref.kind === 'event') router.push({ pathname: '/event/[id]', params: { id: ref.id } });
  else router.push({ pathname: '/provider/[id]', params: { id: ref.id } });
}

/** Go back if possible, otherwise to a fallback route. */
export function backOr(fallback: Parameters<typeof router.replace>[0]) {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
