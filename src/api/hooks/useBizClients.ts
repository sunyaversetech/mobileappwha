import { useQuery } from '@tanstack/react-query';
import { clientsApi } from '../services/bizClients';
import { canManage, useBiz } from './useBiz';

export const clientKeys = {
  all: (id: string) => ['biz', id, 'clients'] as const,
  one: (id: string, userId: string) => ['biz', id, 'clients', userId] as const,
};

/** Everyone with an account who has booked with the business (owners and admins). */
export function useClients(on = true) {
  const { id, acting, role } = useBiz();
  return useQuery({ queryKey: clientKeys.all(id ?? ''), queryFn: () => clientsApi.list(id!), enabled: on && acting && !!id && canManage(role) });
}

/** One client's contact details and bookings here. */
export function useClient(userId: string | null) {
  const { id, acting } = useBiz();
  return useQuery({ queryKey: clientKeys.one(id ?? '', userId ?? ''), queryFn: () => clientsApi.one(id!, userId!), enabled: acting && !!id && !!userId });
}
