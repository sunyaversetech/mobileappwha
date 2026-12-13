import { useCallback } from 'react';
import { useApp } from '@/store/AppStore';
import { eventsApi } from '../services/events';
import { useEventInfo } from './useEvents';

/**
 * The ticket order in progress (Checkout, Payment): its event, and `release`
 * to give the held tickets back when the buyer leaves.
 */
export function useTicketOrder() {
  const { order, setOrder } = useApp();
  const event = useEventInfo(order.eventId);

  const release = useCallback(() => {
    const pi = order.pricing?.paymentIntentId;
    // Best effort: an unreleased hold simply expires on the server.
    if (pi) eventsApi.release(pi).catch(() => undefined);
    setOrder({ eventId: order.eventId, qty: order.qty, guest: order.guest });
  }, [order, setOrder]);

  return { order, setOrder, event, release };
}
