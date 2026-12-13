import { useQuery } from '@tanstack/react-query';
import { useApp } from '@/store/AppStore';
import { ticketsApi } from '../services/tickets';

export const ticketKeys = { mine: ['me', 'tickets'] as const };

/** Your ticket orders and registrations (signed in only). */
export function useMyTickets() {
  const { signedIn } = useApp();
  return useQuery({ queryKey: ticketKeys.mine, queryFn: ticketsApi.mine, enabled: signedIn });
}

/** One order or registration, by its id or one of its pass codes. */
export function useMyTicket(id: string | undefined) {
  const { signedIn } = useApp();
  return useQuery({
    queryKey: ticketKeys.mine,
    queryFn: ticketsApi.mine,
    enabled: signedIn && !!id,
    select: (list) => {
      const t = list.find((x) => x.id === id || x.passes.some((p) => p.code === id));
      if (!t) throw new Error('We couldn’t find this order.');
      return t;
    },
  });
}
