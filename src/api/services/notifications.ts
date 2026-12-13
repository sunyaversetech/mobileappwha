import { api, request } from '../client';

export type ApiNotification = {
  id: string;
  kind: string;
  icon: string;
  title: string;
  body: string;
  /** App route to open, e.g. `/booking/<id>`. */
  href: string | null;
  related_id: string | null;
  created_at: string;
  read: boolean;
};

export type InboxPage = { items: ApiNotification[]; nextCursor: string | null; unread: number };
export type InboxSummary = { personal: number; businesses: { business_id: string; name: string; unread: number }[] };

export const notificationsApi = {
  /** A person's inbox, or a business's when `businessId` is given. */
  list: async (businessId?: string, cursor?: string): Promise<InboxPage> => {
    const { data, meta } = await request<{ items: ApiNotification[] }>('/notifications', { auth: 'required', query: { business_id: businessId, cursor } });
    return { items: data.items, nextCursor: (meta?.next_cursor as string | null) ?? null, unread: Number(meta?.unread_count ?? 0) };
  },
  read: (body: { ids: string[] } | { all: true }, businessId?: string) =>
    api.post<{ unread_count: number }>('/notifications/read', { ...body, business_id: businessId }, { auth: 'required' }),
  summary: () => api.get<InboxSummary>('/notifications/summary', undefined, { auth: 'required' }),
};

/** This device's Expo push token for the signed-in person (`DELETE` it before signing out). */
export const pushTokenApi = {
  register: (token: string, platform: 'ios' | 'android') => api.post<{ registered: boolean }>('/notifications/register-token', { token, platform }, { auth: 'required' }),
  unregister: (token: string) => api.del<{ removed: boolean }>('/notifications/register-token', { token }, { auth: 'required' }),
};
