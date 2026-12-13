import { appendImage, type PickedImage } from '@/lib/pickImage';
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

/** A ticket type as the event routes store it; `_id` keeps its sales on an edit. */
export type TicketOption = { _id?: string; name: string; release_date?: string; close_date?: string; price: number; capacity: number; sold?: number };
type PromoCode = { _id?: string; code?: string; discount_percentage?: number; limit?: number; applicable_options?: string[] };

/** An event as the website's form routes read and write it. */
export type EventDoc = {
  _id: string;
  title: string;
  description?: string;
  image?: string;
  category?: string;
  category_name?: string;
  venue?: string;
  location?: string;
  location_tba?: boolean;
  city?: string;
  community?: string;
  community_name?: string;
  latitude?: number;
  longitude?: number;
  /** "YYYY-MM-DD" both ends. */
  dateRange?: { from?: string; to?: string };
  /** "18:00". */
  startTime?: string;
  endTime?: string;
  price_category?: 'paid' | 'registration' | 'external';
  ticket_link?: string;
  options?: TicketOption[];
  promo_codes?: PromoCode[];
  registration_capacity?: number | null;
  max_tickets_per_request?: number;
  show_remaining_tickets?: boolean;
  event_rules?: string;
  refund_policy?: string;
  host_name?: string;
  support_details?: string;
  email?: string;
  phone_number?: string;
  website_link?: string;
};

/** What a save sends: every field the edit route would otherwise reset. */
export type EventFields = Omit<EventDoc, '_id' | 'image'>;

const dash = (id: string) => ({ ...auth, businessId: id });

async function eventForm(f: Partial<EventFields>, image: PickedImage | null) {
  const form = new FormData();
  for (const [k, v] of Object.entries(f)) {
    if (v === undefined) continue;
    form.append(k, v === null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v));
  }
  if (image) await appendImage(form, 'image', image);
  return form;
}

/** Creating and editing events through the website's routes (`X-Business-Id`). */
export const eventFormApi = {
  get: (id: string, eventId: string) => api.get<{ data: EventDoc }>(`/api/event/single-event-for-form/${encodeURIComponent(eventId)}`, undefined, dash(id)).then((r) => r.data),
  /** A new event needs its cover photo. */
  create: async (id: string, f: EventFields, image: PickedImage) => api.post<{ data: EventDoc }>('/api/event', await eventForm(f, image), dash(id)).then((r) => r.data),
  update: async (id: string, eventId: string, f: EventFields, image: PickedImage | null) =>
    api.patch<{ data: EventDoc }>(`/api/event/edit/${encodeURIComponent(eventId)}`, await eventForm(f, image), dash(id)).then((r) => r.data),
};
