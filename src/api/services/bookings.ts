import { api, request } from '../client';

export type BookingStatus = 'pending' | 'confirmed' | 'rescheduled' | 'arrived' | 'completed' | 'cancelled' | 'no_show' | 'refunded';

export type BookingCard = {
  id: string;
  /** "WHA-1A2B3C" */
  ref: string;
  status: BookingStatus;
  status_label: 'Requested' | 'Confirmed' | 'Checked in' | 'Completed' | 'Cancelled' | 'No-show' | 'Refunded';
  service_name: string;
  business: { id: string; name: string; slug: string | null; image: string | null } | null;
  start_time: string;
  end_time: string;
  timezone: string;
  /** Business-local "YYYY-MM-DD". */
  date: string;
  /** "Thursday, 3 December" */
  date_text: string;
  /** "9:00 – 11:00 am" */
  time_text: string;
  total: number;
  currency: string;
};

export type BookingPassApi = BookingCard & {
  duration_minutes: number;
  duration_text: string;
  team_member: { id: string; name: string; job_title: string | null } | null;
  where: { label: string | null; sub: string | null; lat?: number | null; lng?: number | null };
  business_phone: string | null;
  items: { name: string; sub: string; price: number }[];
  payment_status: string;
  paid_in_app: boolean;
  payment: {
    method: 'venue' | 'card' | 'free';
    amount_paid: number;
    due_at_venue: number;
    deposit: boolean;
    promo_code: string | null;
    promo_discount: number;
    points_used: number;
    refunded_amount: number;
    points_returned: number;
  } | null;
  notes: string | null;
  policy: { text: string; free_until: string | null; can_cancel: boolean; cancel_fee_percent: number | null; can_move: boolean };
  proposal: { start_time: string; end_time: string; date_text: string; time_text: string; note: string | null } | null;
  cancellation: { by: 'customer' | 'business' | 'system'; at: string | null; reason: string | null; late: boolean; fee_percent: number; fee_amount: number } | null;
};

export type CancelResult = { booking: BookingPassApi; fee: { percent: number; amount: number; charged: boolean }; refund?: { amount: number; points: number } };

const auth = { auth: 'required' } as const;
const id = encodeURIComponent;

export const myBookingsApi = {
  list: async (when: 'upcoming' | 'past', cursor?: string) => {
    const { data, meta } = await request<{ items: BookingCard[] }>('/bookings', { ...auth, query: { when, cursor } });
    return { items: data.items, nextCursor: (meta?.next_cursor as string | null) ?? null };
  },
  one: (bookingId: string) => api.get<{ booking: BookingPassApi }>(`/bookings/${id(bookingId)}`, undefined, auth).then((r) => r.booking),
  cancel: (bookingId: string, reason?: string) => api.post<CancelResult>(`/bookings/${id(bookingId)}/cancel`, { reason }, auth),
  reschedule: (bookingId: string, lockId: string) => api.post<{ booking: BookingPassApi }>(`/bookings/${id(bookingId)}/reschedule`, { lock_id: lockId }, auth).then((r) => r.booking),
  answerProposal: (bookingId: string, accept: boolean) => api.post<{ booking: BookingPassApi }>(`/bookings/${id(bookingId)}/proposal`, { accept }, auth).then((r) => r.booking),
};
