import { useQuery } from '@tanstack/react-query';
import { toProvider } from '@/data/business';
import { businessApi } from '../services/businesses';

export const businessKeys = {
  all: ['business'] as const,
  one: (key: string) => ['business', key] as const,
  reviews: (businessId: string) => ['business', businessId, 'reviews'] as const,
  slots: (serviceId: string, date: string, employeeId?: string) => ['slots', serviceId, date, employeeId ?? 'any'] as const,
};

/**
 * A live business ready for its page and the booking steps: services, team,
 * hours, reviews and current deals. Reviews and deals are best effort.
 */
export function useBusiness(key: string | undefined) {
  return useQuery({
    queryKey: businessKeys.one(key ?? ''),
    enabled: !!key,
    staleTime: 60_000,
    queryFn: async () => {
      const b = await businessApi.get(key!);
      const [reviews, deals] = await Promise.all([businessApi.reviews(b._id).catch(() => b.review), businessApi.deals(b._id).catch(() => [])]);
      return toProvider(b, reviews, deals);
    },
  });
}
