import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { modeOf } from '@/data/biz';
import { useApp } from '@/store/AppStore';
import { useAuth } from '@/store/AuthStore';
import type { PickedImage } from '@/lib/pickImage';
import { DEFAULT_ZONE, auTimeZone } from '@/lib/zone';
import { openStripe, stripeReturnUrl } from '@/lib/stripeFlow';
import { bizApi, type BusinessPatch, type ReportRangeKey } from '../services/biz';
import type { ApiHours } from '../services/businesses';
import { useApiMutation } from './useApiMutation';
import { businessKeys } from './useBusiness';

export const bizKeys = {
  all: ['biz'] as const,
  one: (id: string) => ['biz', id] as const,
  identity: (id: string) => ['biz', id, 'identity'] as const,
  payouts: (id: string) => ['biz', id, 'payouts'] as const,
  earnings: (id: string) => ['biz', id, 'earnings'] as const,
  report: (id: string, tab: string, range: ReportRangeKey) => ['biz', id, 'report', tab, range] as const,
  hours: (id: string) => ['biz', id, 'hours'] as const,
};

/**
 * The business the person is acting for (their active business): its summary
 * from the session, its details and setup checklist, and which dashboard it gets.
 */
export function useBiz() {
  const { activeBusiness, status } = useAuth();
  const { account } = useApp();
  const id = activeBusiness?.id;
  const query = useQuery({ queryKey: bizKeys.one(id ?? ''), queryFn: () => bizApi.get(id!), enabled: status === 'signedIn' && !!id });
  return {
    id,
    /** Acting as the business (not the personal account). */
    acting: account === 'business' && !!activeBusiness,
    summary: activeBusiness,
    business: query.data?.business,
    checklist: query.data?.checklist,
    query,
    mode: modeOf(activeBusiness),
    role: activeBusiness?.role ?? null,
    /** The business's time zone, from where it is. */
    tz: auTimeZone(query.data?.business?.latitude, query.data?.business?.longitude) ?? DEFAULT_ZONE,
  };
}

/** Saves business details; the session's summary is refreshed for name, status and booking model. */
export function useBizUpdate(opts: { success?: string; onSuccess?: () => void } = {}) {
  const { id } = useBiz();
  const { reload } = useAuth();
  const qc = useQueryClient();
  return useApiMutation((patch: BusinessPatch) => bizApi.update(id!, patch), {
    success: opts.success,
    invalidate: [businessKeys.all],
    onSuccess: (data) => {
      qc.setQueryData(bizKeys.one(data.business.id), data);
      void reload();
      opts.onSuccess?.();
    },
  });
}

/** The active business's weekly opening hours (null until first saved). */
export function useBizHours(on = true) {
  const { id, acting } = useBiz();
  return useQuery({ queryKey: bizKeys.hours(id ?? ''), queryFn: () => bizApi.hours(id!), enabled: on && acting && !!id });
}

/** Saves opening hours; the public page and free times follow them. */
export function useSaveHours(onSuccess?: () => void) {
  const { id } = useBiz();
  return useApiMutation((h: ApiHours) => bizApi.saveHours(id!, h), {
    invalidate: id ? [bizKeys.hours(id), businessKeys.all, ['slots']] : [],
    onSuccess,
  });
}

/** Replaces the venue photos or the portfolio: keeps `kept` in order, then adds `added`. */
export function useSavePhotos() {
  const { id } = useBiz();
  return useApiMutation(
    (v: { kind: 'photos' | 'portfolio'; kept: string[]; added: PickedImage[] }) => bizApi.savePhotos(id!, v.kind, v.kept, v.added),
    { invalidate: id ? [bizKeys.one(id), businessKeys.all] : [] },
  );
}

/** Changes the logo; the session's summary carries it to the account switcher. */
export function useSetLogo() {
  const { id } = useBiz();
  const { reload } = useAuth();
  return useApiMutation((img: PickedImage) => bizApi.setLogo(id!, img), {
    success: 'Logo updated',
    invalidate: id ? [bizKeys.one(id), businessKeys.all] : [],
    onSuccess: () => void reload(),
  });
}

/** Closes the business for good, cancelling and refunding what's upcoming (owner only). */
export function useCloseBiz(onClosed: () => void) {
  const { id } = useBiz();
  const { reload } = useAuth();
  const qc = useQueryClient();
  return useApiMutation(() => bizApi.close(id!, { cancel_bookings: true, cancel_events: true }), {
    success: (r) => (r.refund_failed.length ? 'Business closed. Some ticket refunds failed; ask WHA support to retry them.' : 'Business closed'),
    onSuccess: async () => {
      qc.removeQueries({ queryKey: bizKeys.all });
      await reload();
      onClosed();
    },
  });
}

/** Owners and admins run the dashboard (money, reports, catalog, clients); the server refuses staff. */
export const canManage = (role: string | null) => role === 'owner' || role === 'admin';

/** The active business's earnings: next payout, this week and recent money in and out. */
export function useEarnings() {
  const { id, acting, role } = useBiz();
  return useQuery({ queryKey: bizKeys.earnings(id ?? ''), queryFn: () => bizApi.earnings(id!), enabled: acting && !!id && canManage(role) });
}

/** Where payouts go (the bank's name and last four digits). */
export function useBizPayouts(on = true) {
  const { id, acting, role } = useBiz();
  return useQuery({ queryKey: bizKeys.payouts(id ?? ''), queryFn: () => bizApi.payouts(id!), enabled: on && acting && !!id && canManage(role), staleTime: 5 * 60_000 });
}

/**
 * Opens Stripe for payouts: the setup page until the owner has finished it,
 * then the Express dashboard (bank details, payouts, tax). Owner only.
 */
export function useOpenPayouts(setUp: boolean, onDone?: () => void) {
  const { id } = useBiz();
  return useApiMutation(
    async () => {
      const { url } = setUp ? await bizApi.payoutsDashboard(id!) : await bizApi.payoutsOnboarding(id!, stripeReturnUrl());
      await openStripe(url);
    },
    { invalidate: id ? [bizKeys.one(id), bizKeys.payouts(id)] : [], onSuccess: onDone },
  );
}

/** One report tab over a range; the last one stays on screen while the next loads. */
export function useReport(tab: string, range: ReportRangeKey) {
  const { id, acting, role } = useBiz();
  return useQuery({ queryKey: bizKeys.report(id ?? '', tab, range), queryFn: () => bizApi.reports(id!, tab, range), enabled: acting && !!id && canManage(role), placeholderData: keepPreviousData });
}
