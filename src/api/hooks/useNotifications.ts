import { useInfiniteQuery, useQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { useApp } from '@/store/AppStore';
import { useAuth } from '@/store/AuthStore';
import { notificationsApi, type InboxPage } from '../services/notifications';
import { useApiMutation } from './useApiMutation';

export const notificationKeys = {
  all: ['notifications'] as const,
  inbox: (businessId?: string) => ['notifications', businessId ?? 'me'] as const,
  summary: ['notifications', 'summary'] as const,
};

/** The business whose inbox is showing, or undefined for the person's own. */
export function useInboxOwner() {
  const { account } = useApp();
  const { activeBusiness } = useAuth();
  return account !== 'personal' ? activeBusiness?.id : undefined;
}

/** The inbox for the current account, newest first, paged. */
export function useInbox() {
  const { signedIn } = useApp();
  const businessId = useInboxOwner();
  return useInfiniteQuery({
    queryKey: notificationKeys.inbox(businessId),
    queryFn: ({ pageParam }) => notificationsApi.list(businessId, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: signedIn,
  });
}

/** Unread count for the current account (the profile badge). */
export function useUnreadCount() {
  const { signedIn } = useApp();
  const businessId = useInboxOwner();
  const q = useQuery({ queryKey: notificationKeys.summary, queryFn: notificationsApi.summary, enabled: signedIn, refetchInterval: 60_000 });
  if (!q.data) return 0;
  return businessId ? (q.data.businesses.find((b) => b.business_id === businessId)?.unread ?? 0) : q.data.personal;
}

/** Marks some or all of the current inbox read, updating the list straight away. */
export function useMarkRead() {
  const qc = useQueryClient();
  const businessId = useInboxOwner();
  const key = notificationKeys.inbox(businessId);
  return useApiMutation((ids: string[] | 'all') => notificationsApi.read(ids === 'all' ? { all: true } : { ids }, businessId), {
    onSuccess: (_, ids) => {
      qc.setQueryData<InfiniteData<InboxPage>>(key, (d) =>
        d && { ...d, pages: d.pages.map((p) => ({ ...p, items: p.items.map((n) => (ids === 'all' || ids.includes(n.id) ? { ...n, read: true } : n)) })) },
      );
      void qc.invalidateQueries({ queryKey: notificationKeys.summary });
    },
  });
}
