import { useQuery } from '@tanstack/react-query';
import { useApp } from '@/store/AppStore';
import { accountApi, type MyDeal } from '../services/account';
import { securityApi } from '../services/security';

export const accountKeys = {
  points: ['me', 'points'] as const,
  deals: (status?: MyDeal['status']) => ['me', 'deals', status ?? 'all'] as const,
  cards: ['me', 'cards'] as const,
  alerts: ['me', 'alerts'] as const,
  push: ['me', 'push'] as const,
  security: ['me', 'security'] as const,
};

/** Reward points balance and history (signed in only). */
export function usePoints() {
  const { signedIn } = useApp();
  return useQuery({ queryKey: accountKeys.points, queryFn: accountApi.points, enabled: signedIn });
}

/** Points balance, 0 while signed out or loading. */
export function usePointsBalance() {
  return usePoints().data?.balance ?? 0;
}

/** Claimed deals with counts per status. */
export function useMyDeals(status?: MyDeal['status']) {
  const { signedIn } = useApp();
  return useQuery({ queryKey: accountKeys.deals(status), queryFn: () => accountApi.myDeals(status), enabled: signedIn });
}

export function useSavedCards() {
  const { signedIn } = useApp();
  return useQuery({ queryKey: accountKeys.cards, queryFn: accountApi.cards, enabled: signedIn });
}

export function useAlerts() {
  const { signedIn } = useApp();
  return useQuery({ queryKey: accountKeys.alerts, queryFn: accountApi.alerts, enabled: signedIn });
}

/** Which push notifications the person wants. */
export function usePushSettings() {
  const { signedIn } = useApp();
  return useQuery({ queryKey: accountKeys.push, queryFn: accountApi.pushSettings, enabled: signedIn });
}

/** The password, two-step verification and passkeys on the account. */
export function useSecurity() {
  const { signedIn } = useApp();
  return useQuery({ queryKey: accountKeys.security, queryFn: securityApi.get, enabled: signedIn });
}
