import { api, request } from '../client';

/** The person's points, claimed deals, saved cards, alerts and push settings. */

export type PointsEntry = { id: string; kind: 'earned' | 'pending' | 'used'; pts: number; title: string; sub: string; date: string; lands_at: string | null };
export type Points = { balance: number; pending: number; balance_value: number; history: PointsEntry[] };

export type MyDeal = {
  id: string;
  deal_id: string;
  status: 'active' | 'used' | 'expired';
  big: string;
  small: string;
  title: string;
  terms: string;
  /** Null when the business behind the deal is no longer on WHA. */
  business: { id: string; name: string; slug: string | null; image: string | null } | null;
  image: string | null;
  note: string;
  ends_at: string | null;
  ends_soon: boolean;
  code: string;
  codes: string[];
  redeemed_at: string | null;
};
export type DealCounts = { active: number; used: number; expired: number };

export type SavedCard = { id: string; brand: string; last4: string; exp_month: number; exp_year: number; default: boolean; wallet: string | null };
export type CardSetup = { setup_intent_client_secret: string; customer_id: string; ephemeral_key: string; publishable_key: string };

export type Alerts = {
  events: { kind: string; event: { id: string; title: string; image: string | null }; option: { id: string; name: string } | null }[];
  times: { service: { id: string; name: string }; business_id: string; start_time: string }[];
};

export type PushSettings = { booking_updates: boolean; reminders: boolean; messages: boolean; saved_updates: boolean; weekly_picks: boolean; offers: boolean };

const auth = { auth: 'required' } as const;

export const accountApi = {
  points: () => api.get<Points>('/me/points', undefined, auth),

  myDeals: (status?: MyDeal['status']) =>
    request<{ items: MyDeal[] }>('/deals/mine', { ...auth, query: { status } }).then((r) => ({ items: r.data.items, counts: (r.meta?.counts ?? { active: 0, used: 0, expired: 0 }) as DealCounts })),
  claimDeal: (dealId: string) => api.post<{ deal: MyDeal; already_claimed: boolean }>(`/deals/${encodeURIComponent(dealId)}/claim`, undefined, auth),

  cards: () => api.get<{ cards: SavedCard[] }>('/me/payment-methods', undefined, auth).then((r) => r.cards),
  setupCard: () => api.post<CardSetup>('/me/payment-methods/setup', undefined, auth),
  makeDefault: (id: string) => api.post<{ cards: SavedCard[] }>(`/me/payment-methods/${encodeURIComponent(id)}/default`, undefined, auth).then((r) => r.cards),
  removeCard: (id: string) => api.del<{ cards: SavedCard[] }>(`/me/payment-methods/${encodeURIComponent(id)}`, undefined, auth).then((r) => r.cards),

  alerts: () => api.get<Alerts>('/me/alerts', undefined, auth),

  pushSettings: () => api.get<{ settings: PushSettings }>('/me/notification-settings', undefined, auth).then((r) => r.settings),
  updatePushSettings: (patch: Partial<PushSettings>) => api.patch<{ settings: PushSettings }>('/me/notification-settings', patch, auth).then((r) => r.settings),
};
