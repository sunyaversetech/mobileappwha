import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useApp } from '@/store/AppStore';
import { bookingApi } from '../services/businesses';
import { myBookingsApi } from '../services/bookings';
import { businessKeys } from './useBusiness';

export const bookingKeys = {
  all: ['me', 'bookings'] as const,
  list: (when: 'upcoming' | 'past') => ['me', 'bookings', when] as const,
  one: (id: string) => ['me', 'bookings', 'one', id] as const,
};

/** Your upcoming or past bookings, paged. */
export function useMyBookings(when: 'upcoming' | 'past') {
  const { signedIn } = useApp();
  return useInfiniteQuery({
    queryKey: bookingKeys.list(when),
    queryFn: ({ pageParam }) => myBookingsApi.list(when, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: signedIn,
  });
}

/** One booking's pass. */
export function useBookingPass(id: string | undefined) {
  const { signedIn } = useApp();
  return useQuery({ queryKey: bookingKeys.one(id ?? ''), queryFn: () => myBookingsApi.one(id!), enabled: signedIn && !!id });
}

/** Free start times for a service on a business-local date. */
export function useSlots(q: { serviceId: string; date: string; timezone: string; employeeId?: string }) {
  return useQuery({
    queryKey: businessKeys.slots(q.serviceId, q.date, q.employeeId),
    queryFn: () => bookingApi.slots(q),
    enabled: !!q.serviceId && !!q.date,
    staleTime: 15_000,
  });
}

/** POST /api/bookings fails with "CODE: reason"; keep the reason. */
export const bookingFailure = (message: string) => message.replace(/^[A-Z_]+:\s*/, '');
