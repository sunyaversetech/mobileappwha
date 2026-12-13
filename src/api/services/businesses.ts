import { api } from '../client';

/** A team member as the public business page returns them. */
export type ApiEmployee = {
  _id: string;
  full_name: string;
  last_name?: string;
  job_title?: string;
  bio?: string;
  employee_photo?: string;
  is_active: boolean;
  service_overrides?: { service_id: string; custom_price?: number; custom_duration?: number }[];
};

export type ApiService = {
  _id: string;
  name: string;
  description?: string;
  category?: string;
  /** The business's category record (`/api/categories`); `category` keeps its name. */
  category_id?: string | null;
  price_type: 'Fixed' | 'From' | 'Free' | 'Custom';
  base_price: number;
  duration_type: 'fixed' | 'not_fixed';
  base_duration: number;
  /** Clean-up minutes after. */
  buffer_time?: number;
  service_type: 'employee_based' | 'resource_based' | 'group_session';
  require_employee_selection?: boolean;
  assigned_employees?: (ApiEmployee | string)[];
  cancellation_policy?: 'anytime' | '2h' | '5h' | '10h' | '24h' | 'non_cancellable';
  is_refundable?: boolean;
  /** Missing means `venue`. */
  payment_mode?: 'venue' | 'app' | 'app_or_venue' | 'deposit';
  deposit_percent?: number;
  is_active: boolean;
};

export type ApiHours = { is24_7: boolean; schedule: { day: string; isOpen: boolean; openTime: string; closeTime: string }[] };

export type ApiReview = {
  _id: string;
  user: { _id: string; name?: string; image?: string } | string | null;
  rating: number;
  comment: string;
  replies?: { _id: string; text: string; created_at: string }[];
  created_at: string;
};

export type ApiBusiness = {
  _id: string;
  business_name: string;
  business_category?: string;
  email?: string;
  phone_number?: string;
  city?: string;
  city_name?: string;
  location?: string;
  image?: string;
  venue_images?: string[];
  portfolio_images?: string[];
  is24_7?: boolean;
  seo_description?: string;
  latitude?: number;
  longitude?: number;
  review: ApiReview[];
  hours: ApiHours | null;
  services: ApiService[];
  employees: ApiEmployee[];
};

export type ApiDeal = {
  _id: string;
  title: string;
  valid_till: string;
  user: { _id: string } | string;
  deals_for?: string;
  description?: string;
  terms_for_the_deal?: string;
  deal_code?: string;
  max_redemptions?: number;
  current_redemptions?: number;
  price?: number;
  discount_percentage?: number;
};

export type LockResult = { lock_id: string; employee_id: string | null };

export type BookingCheckout = {
  checkout: { id: string; expires_at: string } | null;
  method: 'card' | 'free' | 'venue';
  /** The business approves bookings: the card is held, and charged when they accept. */
  request: boolean;
  amounts: { total: number; promo_discount: number; deposit: boolean; pay_now: number; points_used: number; points_value: number; amount_due: number; due_at_venue: number };
  payment: { client_secret: string; payment_intent_id: string; customer_id: string; ephemeral_key: string; publishable_key: string | null } | null;
};

export type BookedBooking = { _id: string; status: string; is_request: boolean; payment_status: string; start_time: string; end_time: string; total_price: number };

const id = encodeURIComponent;

export const businessApi = {
  /** A live business with its services, team, hours and reviews (by id or slug). */
  get: (key: string) => api.get<{ data: ApiBusiness }>(`/api/business/single/${id(key)}`, undefined, { auth: 'none' }).then((r) => r.data),
  reviews: (key: string) => api.get<{ data: ApiReview[] }>('/api/review', { business_id: key }, { auth: 'none' }).then((r) => r.data),
  /** Current deals from this business (the public list has no business filter, so it's filtered here). */
  deals: async (businessId: string) => {
    const { data } = await api.get<{ data: ApiDeal[] }>('/api/deals/get-all', undefined, { auth: 'none' });
    const now = Date.now();
    return data.filter((d) => (typeof d.user === 'string' ? d.user : d.user?._id) === businessId && new Date(d.valid_till).getTime() > now);
  },
  postReview: (businessId: string, rating: number, comment: string) =>
    api.post<{ data: ApiReview; points_awarded: number }>('/api/review', { business_id: businessId, rating, comment }, { auth: 'required' }),
  editReview: (reviewId: string, rating: number, comment: string) => api.patch(`/api/review/edit/${id(reviewId)}`, { rating, comment }, { auth: 'required' }),
  deleteReview: (reviewId: string) => api.post(`/api/review/delete/${id(reviewId)}`, undefined, { auth: 'required' }),
};

export const bookingApi = {
  /** Free start times (UTC ISO) for a service on a business-local date. */
  slots: (q: { serviceId: string; date: string; timezone: string; employeeId?: string }) =>
    api
      .get<{ available_slots: string[] }>('/api/bookings/available-slots', { service_id: q.serviceId, date: q.date, timezone: q.timezone, employee_id: q.employeeId }, { auth: 'none' })
      .then((r) => r.available_slots),
  /** Holds a time for a few minutes; the answer names the team member actually held. */
  lock: (b: { serviceId: string; start: string; timezone: string; employeeId?: string }) =>
    api.post<LockResult>('/api/bookings/lock', { service_id: b.serviceId, start_time: b.start, timezone: b.timezone, employee_id: b.employeeId ?? null }, { auth: 'required' }),
  checkout: (b: { lockId: string; serviceId: string; start: string; method: 'card' | 'venue'; employeeId?: string | null; usePoints?: boolean; promo?: string }) =>
    api.post<BookingCheckout>(
      '/bookings/checkout',
      { lock_id: b.lockId, service_id: b.serviceId, start_time: b.start, method: b.method, employee_id: b.employeeId ?? null, use_points: b.usePoints || undefined, promo_code: b.promo || undefined },
      { auth: 'required' },
    ),
  book: (b: { lockId: string; serviceId: string; start: string; checkoutId?: string; key: string }) =>
    api
      .post<{ message: string; data: BookedBooking }>('/api/bookings', { lock_id: b.lockId, service_id: b.serviceId, start_time: b.start, checkout_id: b.checkoutId, idempotency_key: b.key }, { auth: 'required' })
      .then((r) => r.data),
};
