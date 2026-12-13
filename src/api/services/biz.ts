import { appendImage, type PickedImage } from '@/lib/pickImage';
import { api, request } from '../client';
import type { BusinessSummary } from './auth';

/** The business side: a person's businesses, their details, setup and payouts (`/businesses`). */

export type BookingRules = {
  min_notice_minutes: number;
  book_ahead_days: number | null;
  slot_interval_minutes: number;
  auto_confirm: boolean;
  customers_pick_member: boolean;
  walk_ins_welcome: boolean;
};
export type CancellationPolicy = { free_until_hours: number; late_fee_percent: number; no_show_fee_percent: number; text: string };
export type ServiceArea = { base_city: string | null; travel_radius_km: number | null; travel_fee: { kind: 'free' | 'flat' | 'per_km'; amount: number } | null };
export type Pause = { kind: 'today' | 'tomorrow' | 'custom' | 'indef'; from: string; to: string | null };
export type PayoutSchedule = 'daily' | 'weekly' | 'monthly';

export type BusinessDetail = BusinessSummary & {
  about: string;
  phone: string | null;
  email: string | null;
  website: string | null;
  instagram: string | null;
  /** Owners and admins only. */
  abn?: string | null;
  address: string | null;
  parking_note: string | null;
  base_city: string | null;
  latitude: number | null;
  longitude: number | null;
  photos: string[];
  portfolio: string[];
  booking_link: string | null;
  booking_rules: BookingRules | null;
  cancellation_policy: CancellationPolicy | null;
  pause: Pause | null;
  service_area: ServiceArea | null;
  gst_registered: boolean;
  payouts?: { connected: boolean; charges_enabled: boolean; payouts_enabled: boolean; details_submitted: boolean; schedule: PayoutSchedule };
  verification: { submitted_at: string | null; reviewed_at: string | null; rejection_reason: string | null };
  went_live_at: string | null;
  rating_avg: number | null;
  review_count: number;
  created_at: string | null;
};

export type ChecklistKey = 'basic' | 'contact' | 'photos' | 'payout' | 'id';
export type Checklist = {
  items: { key: ChecklistKey; required: boolean; missing: string[]; done: boolean }[];
  required_done: number;
  required_total: number;
  can_submit: boolean;
};
export type BusinessWithChecklist = { business: BusinessDetail; checklist: Checklist };

export type IdentityCheck = {
  id: string;
  status: 'requires_input' | 'processing' | 'verified' | 'canceled';
  document_type: string | null;
  last_error_code: string | null;
  verified_at: string | null;
  created_at: string;
};
export type PayoutState = {
  connected: boolean;
  details_submitted: boolean;
  charges_enabled: boolean;
  payouts_enabled: boolean;
  schedule: PayoutSchedule;
  action_required: boolean | null;
  disabled_reason: string | null;
  bank: { bank_name: string | null; last4: string } | null;
};

/** What a scanned or typed code is, from the scanner (`POST /businesses/:id/scan`). */
export type Scan = {
  kind: 'deal' | 'ticket' | 'registration';
  /** `deal` / `ticket` can be redeemed; `used` / `tused` already were; `other` belongs to another business. */
  result: 'deal' | 'ticket' | 'used' | 'tused' | 'other' | 'expired' | 'refunded';
  ok: boolean;
  title: string;
  status: string | null;
  status_sub: string | null;
  rows: [string, string][];
  /** What the button does: "Redeem deal", "Check in 2 guests". */
  action: string | null;
};

export type NewBusiness = { name: string; mode: 'venue' | 'mobile'; address?: string; city?: string; latitude?: number; longitude?: number; categories: string[] };
/** Fields PATCH /businesses/:id takes (see the API reference). */
export type BusinessPatch = Partial<{
  name: string;
  about: string;
  phone: string;
  email: string;
  website: string;
  instagram: string;
  abn: string;
  address: string;
  parking_note: string;
  city: string;
  base_city: string;
  latitude: number;
  longitude: number;
  categories: string[];
  mode: 'venue' | 'mobile';
  booking_model: 'book' | 'listed';
  booking_link: string;
  booking_rules: Partial<BookingRules>;
  cancellation_policy: Partial<CancellationPolicy>;
  service_area: Partial<Omit<ServiceArea, 'base_city'>>;
  gst_registered: boolean;
  pause: { kind: Pause['kind']; from?: string; to?: string } | null;
  payout_schedule: PayoutSchedule;
}>;

const auth = { auth: 'required' } as const;
const at = (id: string, rest = '') => `/businesses/${encodeURIComponent(id)}${rest}`;

export const bizApi = {
  mine: () => api.get<{ businesses: BusinessSummary[] }>('/businesses', undefined, auth).then((r) => r.businesses),
  create: (b: NewBusiness) => api.post<BusinessWithChecklist>('/businesses', b, auth),
  get: (id: string) => api.get<BusinessWithChecklist>(at(id), undefined, auth),
  update: (id: string, patch: BusinessPatch) => api.patch<BusinessWithChecklist>(at(id), patch, auth),
  submit: (id: string) => api.post<BusinessWithChecklist>(at(id, '/submit'), undefined, auth),
  close: (id: string, opts: { cancel_bookings?: boolean; cancel_events?: boolean } = {}) =>
    api.post<{ closed: true; bookings_cancelled: number; events_cancelled: number; refund_failed: string[] }>(at(id, '/close'), { confirm: true, ...opts }, auth),

  identity: (id: string) => api.get<{ verification: IdentityCheck | null; checklist: Checklist }>(at(id, '/identity'), undefined, auth),
  startIdentity: (id: string) =>
    api.post<{ verification: IdentityCheck | null; session: { id: string; url: string; client_secret: string; ephemeral_key_secret: string } | null; reused: boolean; checklist: Checklist }>(at(id, '/identity'), undefined, auth),

  payouts: (id: string) => request<{ payouts: PayoutState; checklist: Checklist }>(at(id, '/payouts'), auth).then((r) => ({ ...r.data, stale: !!r.meta?.stale })),
  payoutsOnboarding: (id: string) => api.post<{ url: string; expires_at: string }>(at(id, '/payouts/onboarding'), undefined, auth),
  payoutsDashboard: (id: string) => api.post<{ url: string }>(at(id, '/payouts/dashboard'), undefined, auth),

  /** Shows what a code is, or with `redeem` redeems the deal or checks the ticket in (`done` says what happened). */
  scan: (id: string, code: string, redeem = false) => api.post<{ scan: Scan; done: { status: string; sub: string } | null }>(at(id, '/scan'), { code, redeem }, auth),

  /**
   * Venue photos or portfolio: keeps `kept` (URLs already on the page, in order)
   * and adds `added` (through the dashboard settings route, for this business).
   */
  savePhotos: async (id: string, kind: 'photos' | 'portfolio', kept: string[], added: PickedImage[]) => {
    const [keptKey, fileKey] = kind === 'photos' ? ['existing_images', 'venue_image_'] : ['existing_portfolio', 'portfolio_image_'];
    const form = new FormData();
    form.append(keptKey, JSON.stringify(kept));
    for (const [i, img] of added.entries()) await appendImage(form, `${fileKey}${i}`, img);
    await request('/api/business/settings', { method: 'PATCH', body: form, auth: 'required', businessId: id });
  },
};
