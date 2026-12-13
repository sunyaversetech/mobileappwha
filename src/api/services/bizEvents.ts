import { api } from '../client';

/** An organiser's events: sales, guest lists and changes (`/businesses/:id/events`). */

export type OrganiserEvent = {
  id: string;
  title: string;
  image: string | null;
  /** Business-local "YYYY-MM-DD", or null when the date is to be confirmed. */
  date: string | null;
  /** "Sat 12 Dec · 6:00 pm" */
  when: string;
  starts_at: string | null;
  ticketing: 'paid' | 'free' | 'registration' | 'external' | 'presale' | string;
  sales_paused: boolean;
  cancelled: boolean;
  archived: boolean;
  sold: number;
  /** Null: unlimited. */
  capacity: number | null;
  checked_in: number;
  /** Ticket revenue in dollars, refunds left out. */
  revenue: number;
};

export type GuestStatus = 'not_yet' | 'partly_in' | 'in' | 'refunded';

export type Guest = {
  id: string;
  kind: 'order' | 'registration';
  /** "Priya S." */
  name: string;
  /** "GA × 2" */
  tickets: string;
  quantity: number;
  checked_in: number;
  status: GuestStatus;
  order: string;
  paid: number;
  can_refund: boolean;
};

export type EventAction =
  | { action: 'message'; text: string }
  | { action: 'pause' | 'resume' }
  | { action: 'move'; date: string; start_time?: string; end_time?: string }
  | { action: 'refund'; guest_id: string }
  | { action: 'cancel'; reason?: string };

export type EventActionResult = {
  sent?: number;
  sales_paused?: boolean;
  when?: string;
  date?: string;
  told?: number;
  refunded?: boolean | number;
  amount?: number;
  refund_failed?: string[];
  registrations_cancelled?: number;
};

const auth = { auth: 'required' } as const;
const at = (id: string, rest = '') => `/businesses/${encodeURIComponent(id)}/events${rest}`;

export const bizEventsApi = {
  list: (id: string, when: 'upcoming' | 'past' = 'upcoming') => api.get<{ items: OrganiserEvent[] }>(at(id), { when }, auth).then((r) => r.items),
  guests: (id: string, eventId: string) => api.get<{ event: OrganiserEvent; guests: Guest[] }>(at(id, `/${encodeURIComponent(eventId)}/guests`), undefined, auth),
  act: (id: string, eventId: string, { action, ...body }: EventAction) =>
    api.post<EventActionResult>(at(id, `/${encodeURIComponent(eventId)}/${action}`), Object.keys(body).length ? body : undefined, auth),
};
