import { appendImage, type PickedImage } from '@/lib/pickImage';
import { api } from '../client';
import type { ApiService } from './businesses';

/**
 * The business's catalog through the dashboard routes (`X-Business-Id`): its
 * services (with categories as each service's own text) and its deals.
 */

/** What the service routes take; on an update only the fields sent change. */
export type ServiceInput = Partial<{
  name: string;
  description: string;
  category: string;
  category_id: string | null;
  price_type: ApiService['price_type'];
  base_price: number;
  base_duration: number;
  /** Always send it: the update route sets it on every save, to "fixed" when it is missing. */
  duration_type: ApiService['duration_type'];
  buffer_time: number;
  assigned_employees: string[];
  is_active: boolean;
  payment_mode: NonNullable<ApiService['payment_mode']>;
  deposit_percent: number;
  cancellation_policy: NonNullable<ApiService['cancellation_policy']>;
}>;

const dash = (id: string) => ({ auth: 'required', businessId: id }) as const;
const one = (serviceId: string) => `/api/services/single/${encodeURIComponent(serviceId)}`;

/** A heading on the business's menu. Names are unique within a business. */
export type ServiceCategory = { _id: string; name: string };

const cat = (catId: string) => `/api/categories/${encodeURIComponent(catId)}`;

export const categoriesApi = {
  list: (id: string) => api.get<{ data: ServiceCategory[] }>('/api/categories', undefined, dash(id)).then((r) => r.data),
  create: (id: string, name: string) => api.post<{ data: ServiceCategory }>('/api/categories', { name }, dash(id)).then((r) => r.data),
  rename: (id: string, catId: string, name: string) => api.patch<{ data: ServiceCategory }>(cat(catId), { name }, dash(id)).then((r) => r.data),
  remove: (id: string, catId: string) => api.del(cat(catId), undefined, dash(id)),
};

export const servicesApi = {
  create: (id: string, s: ServiceInput) => api.post<{ data: ApiService }>('/api/services', s, dash(id)).then((r) => r.data),
  update: (id: string, serviceId: string, s: ServiceInput) => api.post<{ data: ApiService }>(one(serviceId), s, dash(id)).then((r) => r.data),
  remove: (id: string, serviceId: string) => api.del(one(serviceId), undefined, dash(id)),
};

/** One of the business's own deals (`GET /api/deals`), with how many were claimed and redeemed. */
export type BizDeal = {
  _id: string;
  title: string;
  description: string;
  terms_for_the_deal: string;
  valid_till: string;
  category: string;
  city: string;
  image?: string;
  /** What the deal costs; 0 is claimed for free (a priced deal is bought, not in the app yet). */
  price?: number;
  discount_percentage?: number;
  max_redemptions: number;
  /** Claimed so far. */
  current_redemptions?: number;
  /** Redeemed at the business (scanned). */
  verifiedRedemptions?: number;
  createdAt?: string;
};

export type DealInput = {
  title: string;
  description: string;
  terms_for_the_deal: string;
  valid_till: string;
  category: string;
  city: string;
  max_redemptions: number;
  price: number;
  discount_percentage: number;
};

async function dealForm(d: Partial<DealInput>, image: PickedImage | null) {
  const form = new FormData();
  for (const [k, v] of Object.entries(d)) if (v !== undefined) form.append(k, String(v));
  if (image) await appendImage(form, 'image', image);
  return form;
}

const dealAt = (path: string, dealId: string) => `/api/deals/${path}/${encodeURIComponent(dealId)}`;

export const dealsApi = {
  list: (id: string) => api.get<{ data: BizDeal[] }>('/api/deals', undefined, dash(id)).then((r) => r.data),
  /** A new deal needs its photo. */
  create: async (id: string, d: DealInput, image: PickedImage) => api.post<BizDeal>('/api/deals', await dealForm(d, image), dash(id)),
  update: async (id: string, dealId: string, d: Partial<DealInput>, image: PickedImage | null) =>
    api.patch<{ data: BizDeal }>(dealAt('edit', dealId), await dealForm(d, image), dash(id)).then((r) => r.data),
  remove: (id: string, dealId: string) => api.post(dealAt('delete', dealId), undefined, dash(id)),
};
