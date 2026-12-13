import { useQuery } from '@tanstack/react-query';
import type { PickedImage } from '@/lib/pickImage';
import { dealsApi, servicesApi, type DealInput, type ServiceInput } from '../services/bizCatalog';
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

export const dealKeys = { all: (id: string) => ['biz', id, 'deals'] as const };

/** The business's own deals, newest first, with claims and redemptions. */
export function useBizDeals() {
  const { id, acting } = useBiz();
  return useQuery({ queryKey: dealKeys.all(id ?? ''), queryFn: () => dealsApi.list(id!), enabled: acting && !!id });
}

/** After a deal changes: the list, the live page and the deals people browse. */
const dealChanged = (id: string | undefined) => (id ? [dealKeys.all(id), businessKeys.all, ['whatsOn']] : []);

/** Publishes a new deal (with its photo) or saves changes to one. */
export function useSaveDeal(onSuccess: () => void) {
  const { id } = useBiz();
  return useApiMutation(
    (v: { dealId?: string; input: DealInput; image: PickedImage | null }) =>
      v.dealId ? dealsApi.update(id!, v.dealId, v.input, v.image) : dealsApi.create(id!, v.input, v.image!),
    { invalidate: dealChanged(id), onSuccess },
  );
}

export function useRemoveDeal() {
  const { id } = useBiz();
  return useApiMutation((dealId: string) => dealsApi.remove(id!, dealId), { success: 'Deal deleted', invalidate: dealChanged(id) });
}

/** Moves services to another category (renaming one, or deleting it to Uncategorised with ''). */
export function useMoveServices(success: string) {
  const { id, keys } = useServiceKeys();
  return useApiMutation((v: { serviceIds: string[]; category: string }) => Promise.all(v.serviceIds.map((s) => servicesApi.update(id!, s, { category: v.category }))), {
    success,
    invalidate: keys,
  });
}
