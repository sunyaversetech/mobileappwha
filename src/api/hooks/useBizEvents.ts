import { useQuery } from '@tanstack/react-query';
import { bizEventsApi, type EventAction, type EventActionResult } from '../services/bizEvents';
import { useApiMutation } from './useApiMutation';
import { useBiz } from './useBiz';

export const bizEventKeys = {
  all: (id: string) => ['biz', id, 'events'] as const,
  list: (id: string, when: 'upcoming' | 'past') => ['biz', id, 'events', 'list', when] as const,
  guests: (id: string, eventId: string) => ['biz', id, 'events', 'guests', eventId] as const,
};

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
