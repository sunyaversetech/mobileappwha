import { api } from '../client';

/** The business's clients: people with an account who have booked here (`/api/clients`, `X-Business-Id`). */

export type Client = {
  user_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  image: string | null;
  bookings_count: number;
  /** What they paid in the app; money taken at the venue isn't counted. */
  total_spent: number;
  last_booking_at: string;
  first_booking_at: string;
};

export type ClientBookingStatus = 'pending' | 'confirmed' | 'rescheduled' | 'arrived' | 'completed' | 'cancelled' | 'no_show' | 'refunded';

export type ClientBooking = {
  _id: string;
  start_time: string;
  status: ClientBookingStatus;
  total_price?: number;
  service_id?: { _id: string; name: string } | null;
  employee_id?: { _id: string; full_name: string } | null;
};

export type ClientDetail = { client: { _id: string; name: string; email?: string; phone_number?: string; image?: string }; bookings: ClientBooking[] };

const dash = (id: string) => ({ auth: 'required', businessId: id }) as const;

export const clientsApi = {
  /** Most recent first. */
  list: (id: string) => api.get<{ data: Client[] }>('/api/clients', undefined, dash(id)).then((r) => r.data),
  /** Their bookings here, newest first. */
  one: (id: string, userId: string) => api.get<{ data: ClientDetail }>(`/api/clients/${encodeURIComponent(userId)}`, undefined, dash(id)).then((r) => r.data),
};
