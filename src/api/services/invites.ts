import { api } from '../client';
import type { BusinessSummary } from './auth';
import type { MemberRole } from './team';

/**
 * Invites to join a business's team, for the person signed in. The invite
 * email links to `whamobile://invite?id=…&token=…`; without the token, the
 * invite must have been sent to this account's email.
 */

export type Invite = {
  id: string;
  role: Exclude<MemberRole, 'owner'>;
  business: { id: string; name: string; slug: string | null; image: string | null; city: string | null; mode: string | null };
  /** Who sent it. */
  invited_by: string | null;
  sent_at: string;
  expires_at: string;
};

const answer = (token?: string) => (token ? { token } : {});

export const invitesApi = {
  /** Open invites to this account's email, newest first. */
  list: () => api.get<{ invites: Invite[] }>('/invites', undefined, { auth: 'required' }).then((r) => r.invites),
  /** Joins the team; the person's businesses come back with the new one. */
  accept: (id: string, token?: string) =>
    api.post<{ business: BusinessSummary; businesses: BusinessSummary[] }>(`/invites/${encodeURIComponent(id)}/accept`, answer(token), { auth: 'required' }),
  decline: (id: string, token?: string) => api.post<{ declined: true }>(`/invites/${encodeURIComponent(id)}/decline`, answer(token), { auth: 'required' }),
};
