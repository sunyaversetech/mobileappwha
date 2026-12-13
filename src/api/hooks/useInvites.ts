import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/store/AuthStore';
import type { BusinessSummary } from '../services/auth';
import { invitesApi } from '../services/invites';
import { useApiMutation } from './useApiMutation';

export const inviteKeys = { all: ['invites'] as const };

type Answer = { id: string; token?: string };

/** Team invites waiting for the signed-in person. */
export function useInvites() {
  const { status } = useAuth();
  return useQuery({ queryKey: inviteKeys.all, queryFn: invitesApi.list, enabled: status === 'signedIn' });
}

/** Joins the team, then re-reads the session so the business shows in the account switcher. */
export function useAcceptInvite(onJoined: (business: BusinessSummary) => void) {
  const { reload } = useAuth();
  return useApiMutation((v: Answer) => invitesApi.accept(v.id, v.token), {
    invalidate: [inviteKeys.all],
    onSuccess: async ({ business }) => {
      await reload().catch(() => null);
      onJoined(business);
    },
  });
}

export function useDeclineInvite(onDone: () => void) {
  return useApiMutation((v: Answer) => invitesApi.decline(v.id, v.token), { invalidate: [inviteKeys.all], success: 'Invite declined.', onSuccess: onDone });
}
