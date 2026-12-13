import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { bizBookingsApi, dashboardApi, type BizAction, type NewBizBooking } from '../services/bizBookings';
import { useApiMutation } from './useApiMutation';
import { businessApi } from '../services/businesses';
import { canManage, useBiz } from './useBiz';

export const bizBookingKeys = {
  all: (id: string) => ['biz', id, 'bookings'] as const,
  calendar: (id: string, days: number) => ['biz', id, 'bookings', 'calendar', days] as const,
  one: (id: string, bookingId: string) => ['biz', id, 'bookings', 'one', bookingId] as const,
  blocks: (id: string, days: number) => ['biz', id, 'bookings', 'blocks', days] as const,
  services: (id: string) => ['biz', id, 'services'] as const,
  /** Bookable profiles; under the team's keys so team changes refresh them. */
  team: (id: string) => ['biz', id, 'team', 'employees'] as const,
};

/** The active business's calendar from today: `days` days of bookings, counts per day and open requests. */
export function useBizCalendar(days = 7, on = true) {
  const { id, acting } = useBiz();
  return useQuery({
    queryKey: bizBookingKeys.calendar(id ?? '', days),
    queryFn: () => bizBookingsApi.calendar(id!, { days }),
    enabled: on && acting && !!id,
    placeholderData: keepPreviousData,
  });
}

/** One booking with the customer's history here. */
export function useBizBooking(bookingId: string | null | undefined) {
  const { id, acting } = useBiz();
  return useQuery({
    queryKey: bizBookingKeys.one(id ?? '', bookingId ?? ''),
    queryFn: () => bizBookingsApi.one(id!, bookingId!),
    enabled: acting && !!id && !!bookingId,
  });
}

/** Blocked time over `days` days from today. */
export function useBizBlocks(days = 7) {
  const { id, acting } = useBiz();
  return useQuery({ queryKey: bizBookingKeys.blocks(id ?? '', days), queryFn: () => bizBookingsApi.blocks(id!, { days }), enabled: acting && !!id });
}

/** The business's services and team members, for adding a booking or filtering the calendar. */
/** Staff, whom the dashboard routes refuse, read the live page instead (active services and team only). */
export function useBizServices() {
  const { id, acting, role } = useBiz();
  return useQuery({
    queryKey: bizBookingKeys.services(id ?? ''),
    queryFn: () => (canManage(role) ? dashboardApi.services(id!) : businessApi.get(id!).then((b) => b.services)),
    enabled: acting && !!id,
    staleTime: 60_000,
  });
}

export function useBizTeamMembers() {
  const { id, acting, role } = useBiz();
  return useQuery({
    queryKey: bizBookingKeys.team(id ?? ''),
    queryFn: () => (canManage(role) ? dashboardApi.employees(id!) : businessApi.get(id!).then((b) => b.employees)),
    enabled: acting && !!id,
    staleTime: 60_000,
  });
}

type Opts<T> = { success?: string | ((data: T) => string | null); onSuccess?: (data: T) => void };

/** Accept, decline, cancel, move, check in, no-show, complete or message; the calendar refetches. */
export function useBizBookingAction(opts: Opts<Awaited<ReturnType<typeof bizBookingsApi.act>>> = {}) {
  const { id } = useBiz();
  return useApiMutation((v: { bookingId: string } & BizAction) => bizBookingsApi.act(id!, v.bookingId, v), {
    invalidate: [bizBookingKeys.all(id ?? '')],
    success: opts.success,
    onSuccess: opts.onSuccess,
  });
}

/** A walk-in or phone booking. */
export function useAddBizBooking(opts: Opts<Awaited<ReturnType<typeof bizBookingsApi.add>>> = {}) {
  const { id } = useBiz();
  return useApiMutation((b: NewBizBooking) => bizBookingsApi.add(id!, b), { invalidate: [bizBookingKeys.all(id ?? '')], ...opts });
}

export function useBlockTime(opts: Opts<Awaited<ReturnType<typeof bizBookingsApi.block>>> = {}) {
  const { id } = useBiz();
  return useApiMutation((b: Parameters<typeof bizBookingsApi.block>[1]) => bizBookingsApi.block(id!, b), { invalidate: [bizBookingKeys.all(id ?? '')], ...opts });
}

export function useUnblockTime(opts: Opts<unknown> = {}) {
  const { id } = useBiz();
  return useApiMutation((blockId: string) => bizBookingsApi.unblock(id!, blockId), { invalidate: [bizBookingKeys.all(id ?? '')], ...opts });
}
