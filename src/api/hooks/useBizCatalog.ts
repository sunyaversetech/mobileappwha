import { useQuery } from '@tanstack/react-query';
import type { ApiService } from '@/api/services/businesses';
import type { PickedImage } from '@/lib/pickImage';
import { categoriesApi, dealsApi, servicesApi, type DealInput, type ServiceCategory, type ServiceInput } from '../services/bizCatalog';
import { canManage, useBiz } from './useBiz';
import { bizBookingKeys } from './useBizBookings';
import { useApiMutation } from './useApiMutation';
import { businessKeys } from './useBusiness';

export const catalogKeys = { categories: (id: string) => ['biz', id, 'categories'] as const };

/** After a service changes: the catalog, the calendar's lists, the live page and free times. */
function useServiceKeys() {
  const { id } = useBiz();
  return { id, keys: id ? [bizBookingKeys.services(id), catalogKeys.categories(id), bizBookingKeys.team(id), businessKeys.all, ['slots']] : [] };
}

/** The headings on the business's menu. */
/** Owners and admins only: the server refuses staff. */
export function useServiceCategories() {
  const { id, acting, role } = useBiz();
  return useQuery({ queryKey: catalogKeys.categories(id ?? ''), queryFn: () => categoriesApi.list(id!), enabled: acting && !!id && canManage(role) });
}

/** Adds a service, or changes one when `serviceId` is given; `newCategory` is created first and the service filed under it. */
export function useSaveService(success = 'Service saved') {
  const { id, keys } = useServiceKeys();
  return useApiMutation(
    async (v: { serviceId?: string; input: ServiceInput; newCategory?: string }) => {
      let input = v.input;
      if (v.newCategory) {
        const c = await categoriesApi.create(id!, v.newCategory);
        input = { ...input, category_id: c._id, category: c.name };
      }
      return v.serviceId ? servicesApi.update(id!, v.serviceId, input) : servicesApi.create(id!, input);
    },
    { success, invalidate: keys },
  );
}

/** A service to refile: its id, and its duration type (the update route resets that when it isn't sent). */
export type FiledService = Pick<ApiService, '_id' | 'duration_type'>;

/** Each service keeps its category's name as text (the live page groups by it), so a rename or delete updates them too. */
const refile = (id: string, services: FiledService[], input: ServiceInput) =>
  Promise.all(services.map((s) => servicesApi.update(id, s._id, { ...input, duration_type: s.duration_type })));

export function useAddCategory() {
  const { id, keys } = useServiceKeys();
  return useApiMutation((name: string) => categoriesApi.create(id!, name), { success: 'Category added', invalidate: keys });
}

export function useRenameCategory() {
  const { id, keys } = useServiceKeys();
  return useApiMutation(
    async (v: { cat: ServiceCategory; name: string; services: FiledService[] }) => {
      const c = await categoriesApi.rename(id!, v.cat._id, v.name);
      await refile(id!, v.services, { category_id: c._id, category: c.name });
    },
    { success: 'Category renamed', invalidate: keys },
  );
}

/** Deletes a category; its services move to Uncategorised. */
export function useDeleteCategory() {
  const { id, keys } = useServiceKeys();
  return useApiMutation(
    async (v: { cat: ServiceCategory; services: FiledService[] }) => {
      await refile(id!, v.services, { category_id: null, category: '' });
      await categoriesApi.remove(id!, v.cat._id);
    },
    { success: 'Category deleted', invalidate: keys },
  );
}

export function useRemoveService() {
  const { id, keys } = useServiceKeys();
  return useApiMutation((serviceId: string) => servicesApi.remove(id!, serviceId), { success: 'Service deleted', invalidate: keys });
}

export const dealKeys = { all: (id: string) => ['biz', id, 'deals'] as const };

/** The business's own deals, newest first, with claims and redemptions. */
/** Owners and admins only: the server refuses staff. */
export function useBizDeals() {
  const { id, acting, role } = useBiz();
  return useQuery({ queryKey: dealKeys.all(id ?? ''), queryFn: () => dealsApi.list(id!), enabled: acting && !!id && canManage(role) });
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
