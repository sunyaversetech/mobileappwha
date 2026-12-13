import { api } from '../client';
import type { ApiService } from './businesses';

/**
 * The business's catalog through the dashboard routes (`X-Business-Id`): its
 * services, with categories as each service's own text.
 */

/** What the service routes take; on an update only the fields sent change. */
export type ServiceInput = Partial<{
  name: string;
  description: string;
  category: string;
  price_type: ApiService['price_type'];
  base_price: number;
  base_duration: number;
  buffer_time: number;
  assigned_employees: string[];
  is_active: boolean;
  payment_mode: NonNullable<ApiService['payment_mode']>;
  deposit_percent: number;
  cancellation_policy: NonNullable<ApiService['cancellation_policy']>;
}>;

const dash = (id: string) => ({ auth: 'required', businessId: id }) as const;
const one = (serviceId: string) => `/api/services/single/${encodeURIComponent(serviceId)}`;

export const servicesApi = {
  create: (id: string, s: ServiceInput) => api.post<{ data: ApiService }>('/api/services', s, dash(id)).then((r) => r.data),
  update: (id: string, serviceId: string, s: ServiceInput) => api.post<{ data: ApiService }>(one(serviceId), s, dash(id)).then((r) => r.data),
  remove: (id: string, serviceId: string) => api.del(one(serviceId), undefined, dash(id)),
};
