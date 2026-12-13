import { api } from '../client';

/** Events: the website's public event routes plus the app's reminder, waitlist and ticket routes. */

export type ApiEventOption = {
  _id: string;
  name?: string;
  release_date?: string | null;
  close_date?: string | null;
  price?: number | null;
  capacity?: number | null;
  sold?: number | null;
  held?: number | null;
};

/** One event as `/api/event/single-event/:slug` returns it. */
export type ApiEvent = {
  _id: string;
  slug?: string;
  title: string;
  description?: string;
  dateRange?: { from: string; to: string };
  startTime?: string;
  endTime?: string;
  venue?: string;
  location?: string;
  location_tba?: boolean;
  city?: string;
  city_name?: string;
  category?: string;
  category_name?: string;
  image?: string;
  latitude?: number;
  longitude?: number;
  price_category?: 'registration' | 'paid' | 'external';
  ticket_link?: string | null;
  options?: ApiEventOption[];
  registration_capacity?: number | null;
  registration_sold?: number | null;
  max_tickets_per_request?: number | null;
  show_remaining_tickets?: boolean;
  event_rules?: string;
  refund_policy?: string;
  host_name?: string;
  support_details?: string;
  email?: string;
  phone_number?: string;
  website_link?: string;
  sales_paused?: boolean;
  cancelled_at?: string | null;
  archived?: boolean;
  user?: { _id: string; email?: string; business_name?: string; name?: string; city?: string; location?: string; image?: string; slug?: string } | null;
};

export type EventMe = {
  reminders: { on_sale: boolean; before: boolean };
  waitlists: (string | null)[];
  tickets: { presale: boolean; sale_date: string | null; on_sale: boolean };
  organiser: { id: string; following: boolean; followers: number } | null;
};

export type CartItem = { optionId: string; quantity: number };

export type TicketPricing = {
  clientSecret: string;
  paymentIntentId: string;
  invoiceNumber: string;
  items: { optionId: string; name: string; quantity: number; unitPrice: number; originalPrice: number; discounted: boolean }[];
  ticketTotal: number;
  serviceFee: number;
  surcharge: number;
  totalToPay: number;
  promoApplied: boolean;
  pointsUsed?: number;
  pointsValue?: number;
};

export type GuestInfo = { name: string; email: string; phone: string };

export type PurchaseReceipt = {
  holderName: string;
  event: { title: string; image?: string; venue?: string; location?: string; dateRange?: { from: string; to: string }; slug?: string; startTime?: string; endTime?: string };
  items: { optionName: string; uniqueKeys: string[]; quantity: number; unitPrice: number }[];
  invoiceNumber: string;
  ticketTotal: number;
  serviceFee: number;
  surcharge: number;
  totalAmount: number;
  promoCode?: string;
  createdAt: string;
};

export type Purchase = {
  success: true;
  purchaseId: string;
  invoiceNumber: string;
  items: { optionName: string; codes: string[] }[];
  signedIn: boolean;
  receipt?: PurchaseReceipt;
};

const id = encodeURIComponent;

export const eventsApi = {
  bySlug: (slug: string) => api.get<{ data: ApiEvent }>(`/api/event/single-event/${id(slug)}`, undefined, { auth: 'none' }).then((r) => r.data),
  me: (eventId: string) => api.get<EventMe>(`/events/${id(eventId)}/me`, undefined, { auth: 'required' }),

  remind: (eventId: string, kind: 'on_sale' | 'before') => api.post<{ reminder: { kind: string; on: boolean } }>(`/events/${id(eventId)}/remind`, { kind }, { auth: 'required' }),
  unremind: (eventId: string, kind: 'on_sale' | 'before') => api.del(`/events/${id(eventId)}/remind`, undefined, { auth: 'required', query: { kind } }),
  joinWaitlist: (eventId: string, optionId: string | null) =>
    api.post<{ waitlist: { option_id: string | null; on: boolean } }>(`/events/${id(eventId)}/waitlist`, optionId ? { option_id: optionId } : {}, { auth: 'required' }),
  leaveWaitlist: (eventId: string, optionId: string | null) =>
    api.del(`/events/${id(eventId)}/waitlist`, undefined, { auth: 'required', query: { option_id: optionId ?? undefined } }),

  /** Prices the cart on the server and creates (or updates) its Stripe PaymentIntent. */
  price: (body: { eventId: string; items: CartItem[]; promoCode?: string; previousPaymentIntentId?: string; use_points?: boolean }) =>
    api.post<TicketPricing>('/event/ticket/price', body),
  /** Holds the seats for 5 minutes while the card is charged. */
  hold: (eventId: string, items: CartItem[], paymentIntentId: string) =>
    api.post<{ success: boolean; expiresAt: string }>('/api/event/ticket/hold', { eventId, items, paymentIntentId }),
  release: (paymentIntentId: string) => api.post('/api/event/ticket/hold/release', { paymentIntentId }, { auth: 'none' }),
  /** Finishes the order after the card was charged; safe to retry. */
  purchase: (eventId: string, paymentIntentId: string, guestInfo?: GuestInfo) => api.post<Purchase>('/api/event/ticket/purchase', { eventId, paymentIntentId, guestInfo }),

  /** Free registration: one spot per account. */
  register: (eventId: string) => api.post<{ success: true; message: string; uniqueKey: string }>('/api/event/redeem', { eventId }, { auth: 'required' }),
};

/** Ticket quantities as the server's cart items. */
export const toCartItems = (qty: Record<string, number>): CartItem[] =>
  Object.entries(qty)
    .filter(([, n]) => n > 0)
    .map(([optionId, quantity]) => ({ optionId, quantity }));

/**
 * Prices a cart and holds its tickets. Re-pricing (a promo code, points) passes
 * the previous PaymentIntent, which the server releases once the new price is in.
 */
export async function priceAndHold(eventId: string, items: CartItem[], opts: { promoCode?: string; usePoints?: boolean; previous?: string } = {}) {
  const pricing = await eventsApi.price({
    eventId,
    items,
    promoCode: opts.promoCode || undefined,
    previousPaymentIntentId: opts.previous,
    use_points: opts.usePoints || undefined,
  });
  const hold = await eventsApi.hold(eventId, items, pricing.paymentIntentId);
  return { pricing, holdUntil: new Date(hold.expiresAt).getTime() };
}

export type FollowState = { business_id: string; following: boolean; followers: number };

export const followApi = {
  get: (businessId: string) => api.get<FollowState>(`/following/${id(businessId)}`, undefined, { auth: 'required' }),
  follow: (businessId: string) => api.put<FollowState>(`/following/${id(businessId)}`, undefined, { auth: 'required' }),
  unfollow: (businessId: string) => api.del<FollowState>(`/following/${id(businessId)}`, undefined, { auth: 'required' }),
  list: () => api.get<{ items: { id: string; name: string; slug: string | null; image: string | null; city: string | null }[] }>('/following', undefined, { auth: 'required' }),
};
