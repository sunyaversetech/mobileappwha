import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { modeOf } from '@/data/biz';
import { useApp } from '@/store/AppStore';
import { useAuth } from '@/store/AuthStore';
import { bizApi, type BusinessPatch, type ReportRangeKey } from '../services/biz';
import { useApiMutation } from './useApiMutation';

export const bizKeys = {
  all: ['biz'] as const,
  one: (id: string) => ['biz', id] as const,
  identity: (id: string) => ['biz', id, 'identity'] as const,
  payouts: (id: string) => ['biz', id, 'payouts'] as const,
  earnings: (id: string) => ['biz', id, 'earnings'] as const,
  report: (id: string, tab: string, range: ReportRangeKey) => ['biz', id, 'report', tab, range] as const,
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
  };
}

/** Saves business details; the session's summary is refreshed for name, status and booking model. */
export function useBizUpdate(opts: { success?: string; onSuccess?: () => void } = {}) {
  const { id } = useBiz();
  const { reload } = useAuth();
  const qc = useQueryClient();
  return useApiMutation((patch: BusinessPatch) => bizApi.update(id!, patch), {
    success: opts.success,
    onSuccess: (data) => {
      qc.setQueryData(bizKeys.one(data.business.id), data);
      void reload();
      opts.onSuccess?.();
    },
  });
}

/** Owners and admins see money and reports; the server refuses staff. */
const canManage = (role: string | null) => role === 'owner' || role === 'admin';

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

/** One report tab over a range; the last one stays on screen while the next loads. */
export function useReport(tab: string, range: ReportRangeKey) {
  const { id, acting, role } = useBiz();
  return useQuery({ queryKey: bizKeys.report(id ?? '', tab, range), queryFn: () => bizApi.reports(id!, tab, range), enabled: acting && !!id && canManage(role), placeholderData: keepPreviousData });
}
