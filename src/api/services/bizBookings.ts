import { api } from '../client';
import type { ApiEmployee, ApiService } from './businesses';

/** A business's calendar: bookings, requests, actions and blocked time (`/businesses/:id/bookings`, `/blocks`). */

/** What the app's status pill shows. */
export type BizTag = 'request' | 'moved' | 'in' | 'next' | 'ok' | 'done' | 'cancel' | 'bcancel' | 'noshow';

type Person = { id: string; name: string };

export type BizBooking = {
  id: string;
  ref: string;
  /** Business-local "YYYY-MM-DD". */
  date: string;
  start_time: string;
  end_time: string;
  /** "9:30 am" in the business's zone. */
  time_text: string;
  /** "45 min" */
  len_text: string;
  customer: { id: string | null; name: string; phone: string | null; has_account: boolean };
  service: Person;
  team_member: Person | null;
  price: number;
  currency: string;
  tag: BizTag;
  is_request: boolean;
  source: 'online' | 'walk_in' | 'phone';
  note: string | null;
  paid_in_app: boolean;
  payment?: { deal: { code: string; discount: number } | null };
  proposal: { start_time: string; end_time: string; time_text: string; date: string; team_member: Person | null; note: string | null } | null;
  cancellation: { by: string; reason: string | null; fee_percent: number } | null;
};

export type BizCalendar = { timezone: string; days: { date: string; booked: number }[]; items: BizBooking[]; requests: BizBooking[] };

export type BizClientHistory = { visits: number; no_shows: number; history: { id: string; date: string; service_name: string; status: string; price: number }[] };

export type NewBizBooking = {
  service_id: string;
  /** "now" books a walk-in that starts checked in. */
  start_time: 'now' | string;
  employee_id?: string;
  client: { customer_id: string } | { name: string; phone?: string };
  note?: string;
  source: 'walk_in' | 'phone';
};

export type BizAction =
  | { action: 'accept' | 'check-in' | 'no-show' | 'complete' }
  | { action: 'decline' | 'cancel'; reason?: string }
  | { action: 'move'; start_time: string; employee_id?: string; note?: string }
  | { action: 'message'; text: string };

export type BizActionResult = { booking: BizBooking; fee?: { percent: number; amount: number; charged: boolean } };

export type Block = { id: string; start_time: string; end_time: string; reason: string | null; team_members: Person[] };

const auth = { auth: 'required' } as const;
const at = (id: string, rest = '') => `/businesses/${encodeURIComponent(id)}${rest}`;

export const bizBookingsApi = {
  /** Bookings over `days` days from `from` (business-local; default today), with a count per day and open requests. */
  calendar: (id: string, q: { from?: string; days?: number } = {}) => api.get<BizCalendar>(at(id, '/bookings'), q, auth),
  one: (id: string, bookingId: string) => api.get<{ booking: BizBooking; client: BizClientHistory }>(at(id, `/bookings/${encodeURIComponent(bookingId)}`), undefined, auth),
  add: (id: string, b: NewBizBooking) => api.post<{ booking: BizBooking }>(at(id, '/bookings'), b, auth),
  act: (id: string, bookingId: string, { action, ...body }: BizAction) =>
    api.post<BizActionResult>(at(id, `/bookings/${encodeURIComponent(bookingId)}/${action}`), Object.keys(body).length ? body : undefined, auth),

  blocks: (id: string, q: { from?: string; days?: number } = {}) => api.get<{ blocks: Block[] }>(at(id, '/blocks'), q, auth).then((r) => r.blocks),
  block: (id: string, b: { start_time: string; end_time: string; employee_ids?: string[]; reason?: string }) =>
    api.post<{ block: Block; bookings_in_block: number }>(at(id, '/blocks'), b, auth),
  unblock: (id: string, blockId: string) => api.del(at(id, `/blocks/${encodeURIComponent(blockId)}`), undefined, auth),
};

/** The dashboard's own lists for a business (website routes, acting for it with `X-Business-Id`). */
export const dashboardApi = {
  /** All the business's services, active or not, with their team populated. */
  services: (id: string) => api.get<{ data: ApiService[] }>('/api/services', undefined, { ...auth, businessId: id }).then((r) => r.data),
  /** The business's bookable team members. */
  employees: (id: string) => api.get<{ data: ApiEmployee[] }>('/api/employees', undefined, { ...auth, businessId: id }).then((r) => r.data),
};
