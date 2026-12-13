import { useMemo } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { toReview } from '@/data/business';
import { fmtDay } from '@/data/catalog';
import { fromYmd } from '@/lib/zone';
import { useAuth } from '@/store/AuthStore';
import { bizApi } from '../services/biz';
import { businessApi } from '../services/businesses';
import { useApiMutation } from './useApiMutation';
import { useBiz } from './useBiz';
import { useMyBookings } from './useBookings';
import { businessKeys } from './useBusiness';

/** Your review of each of these businesses, if any (rating and id). */
export function useMyRatings(businessIds: string[]) {
  const { user: me } = useAuth();
  return useQueries({
    queries: businessIds.map((id) => ({
      queryKey: businessKeys.reviews(id),
      queryFn: () => businessApi.reviews(id),
      enabled: !!me,
      staleTime: 60_000,
    })),
    combine: (results) => {
      const ratings: Record<string, number> = {};
      results.forEach((r, i) => {
        const mine = r.data?.map(toReview).find((x) => x.userId === me?.id);
        if (mine) ratings[businessIds[i]] = mine.rating;
      });
      return { ratings, pending: results.some((r) => r.isPending && r.fetchStatus !== 'idle') };
    },
  });
}

/** A business you've completed a booking with (its latest one). */
export type ReviewTarget = { businessId: string; biz: string; svc: string; when: string; img: string | null; bookingId: string };

/**
 * Businesses you can review: past bookings marked completed, latest per
 * business, minus those you've reviewed. `done` keeps the reviewed ones too.
 */
export function useToReview() {
  const past = useMyBookings('past');
  const done = useMemo(() => {
    const seen = new Map<string, ReviewTarget>();
    for (const b of past.data?.pages.flatMap((p) => p.items) ?? []) {
      if (b.status !== 'completed' || !b.business || seen.has(b.business.id)) continue;
      seen.set(b.business.id, { businessId: b.business.id, biz: b.business.name, svc: b.service_name, when: fmtDay(fromYmd(b.date)), img: b.business.image, bookingId: b.id });
    }
    return [...seen.values()];
  }, [past.data]);
  const { ratings, pending } = useMyRatings(done.map((d) => d.businessId));
  const left = pending ? [] : done.filter((d) => !ratings[d.businessId]);
  return { query: past, done, left, ratings, pending };
}

/** The active business's reviews, newest first. */
export function useBizReviews() {
  const { id, acting } = useBiz();
  return useQuery({
    queryKey: businessKeys.reviews(id ?? ''),
    queryFn: () => businessApi.reviews(id!),
    select: (list) => list.map(toReview).sort((a, b) => b.date.localeCompare(a.date)),
    enabled: acting && !!id,
    staleTime: 60_000,
  });
}

/** Posts the business's reply; its reviews and page refetch. */
export function useReplyReview(onSuccess?: () => void) {
  const { id } = useBiz();
  return useApiMutation((v: { reviewId: string; reply: string }) => bizApi.replyReview(id!, v.reviewId, v.reply), {
    invalidate: [businessKeys.one(id ?? '')],
    success: 'Reply posted.',
    onSuccess,
  });
}
