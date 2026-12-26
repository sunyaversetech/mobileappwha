import { useQuery } from '@tanstack/react-query';
import { geocode } from '@/lib/geocode';
import type { PickedImage } from '@/lib/pickImage';
import { bizEventsApi, eventFormApi, type EventAction, type EventActionResult, type EventFields } from '../services/bizEvents';
import { useApiMutation } from './useApiMutation';
import { useBiz } from './useBiz';

export const bizEventKeys = {
  all: (id: string) => ['biz', id, 'events'] as const,
  list: (id: string, when: 'upcoming' | 'past') => ['biz', id, 'events', 'list', when] as const,
  guests: (id: string, eventId: string) => ['biz', id, 'events', 'guests', eventId] as const,
  doc: (id: string, eventId: string) => ['biz', id, 'events', 'doc', eventId] as const,
};

/** One event in full, for the editor. */
export function useEventDoc(eventId: string | undefined) {
  const { id, acting } = useBiz();
  return useQuery({ queryKey: bizEventKeys.doc(id ?? '', eventId ?? ''), queryFn: () => eventFormApi.get(id!, eventId!), enabled: acting && !!id && !!eventId, gcTime: 0 });
}

/**
 * Publishes a new event (with its cover) or saves changes to one; the
 * organiser's lists and What's On refetch. `at` places it on the map: a known
 * position, or an address to look up.
 */
export function useSaveEvent(onSuccess: () => void) {
  const { id, business } = useBiz();
  return useApiMutation(
    async (v: { eventId?: string; fields: EventFields; image: PickedImage | null; at?: { latitude: number; longitude: number } | string }) => {
      const found = typeof v.at === 'string' ? await geocode(v.at) : v.at;
      // A new event needs a position (the create route can't store none): the business's own, when the address can't be found.
      const home = business?.latitude != null && business?.longitude != null ? { latitude: business.latitude, longitude: business.longitude } : null;
      const at = found ?? (v.eventId ? null : home);
      const fields = at ? { ...v.fields, ...at } : v.fields;
      return v.eventId ? eventFormApi.update(id!, v.eventId, fields, v.image) : eventFormApi.create(id!, fields, v.image!);
    },
    { invalidate: [bizEventKeys.all(id ?? ''), ['whatsOn'], ['event']], onSuccess },
  );
}

/** The active business's events with sales and check-ins. */
export function useOrganiserEvents(when: 'upcoming' | 'past' = 'upcoming', on = true) {
  const { id, acting } = useBiz();
  return useQuery({ queryKey: bizEventKeys.list(id ?? '', when), queryFn: () => bizEventsApi.list(id!, when), enabled: on && acting && !!id });
}

/** One event's guests (orders and registrations). */
export function useGuestList(eventId: string | null | undefined) {
  const { id, acting } = useBiz();
  return useQuery({ queryKey: bizEventKeys.guests(id ?? '', eventId ?? ''), queryFn: () => bizEventsApi.guests(id!, eventId!), enabled: acting && !!id && !!eventId });
}

/** Message guests, pause or resume sales, move, refund one guest or cancel; events and guests refetch. */
export function useEventAction(opts: { success?: (d: EventActionResult, v: { eventId: string } & EventAction) => string | null } = {}) {
  const { id } = useBiz();
  return useApiMutation((v: { eventId: string } & EventAction) => bizEventsApi.act(id!, v.eventId, v), {
    invalidate: [bizEventKeys.all(id ?? '')],
    success: opts.success,
  });
}
