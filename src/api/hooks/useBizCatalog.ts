import { servicesApi, type ServiceInput } from '../services/bizCatalog';
import { useBiz } from './useBiz';
import { bizBookingKeys } from './useBizBookings';
import { useApiMutation } from './useApiMutation';
import { businessKeys } from './useBusiness';

/** After a service changes: the catalog, the calendar's lists, the live page and free times. */
function useServiceKeys() {
  const { id } = useBiz();
  return { id, keys: id ? [bizBookingKeys.services(id), bizBookingKeys.team(id), businessKeys.all, ['slots']] : [] };
}

/** Adds a service, or changes one when `serviceId` is given. */
export function useSaveService(success = 'Service saved') {
  const { id, keys } = useServiceKeys();
  return useApiMutation((v: { serviceId?: string; input: ServiceInput }) => (v.serviceId ? servicesApi.update(id!, v.serviceId, v.input) : servicesApi.create(id!, v.input)), {
    success,
    invalidate: keys,
  });
}

export function useRemoveService() {
  const { id, keys } = useServiceKeys();
  return useApiMutation((serviceId: string) => servicesApi.remove(id!, serviceId), { success: 'Service deleted', invalidate: keys });
}

/** Moves services to another category (renaming one, or deleting it to Uncategorised with ''). */
export function useMoveServices(success: string) {
  const { id, keys } = useServiceKeys();
  return useApiMutation((v: { serviceIds: string[]; category: string }) => Promise.all(v.serviceIds.map((s) => servicesApi.update(id!, s, { category: v.category }))), {
    success,
    invalidate: keys,
  });
}
