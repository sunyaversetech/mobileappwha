import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toEventInfo } from '@/data/events';
import { useApp } from '@/store/AppStore';
import { eventsApi, followApi, type EventMe } from '../services/events';
import { useApiMutation } from './useApiMutation';

export const eventKeys = {
  detail: (slug: string) => ['event', slug] as const,
  me: (id: string) => ['event', 'me', id] as const,
};

/** One event by slug, mapped to the design's EventInfo. */
export function useEventInfo(slug: string | undefined) {
  return useQuery({
    queryKey: eventKeys.detail(slug ?? ''),
    queryFn: () => eventsApi.bySlug(slug!),
    select: toEventInfo,
    enabled: !!slug,
  });
}

/** The signed-in person's reminders, waitlists and follow state on an event. */
export function useEventMe(eventId: string | undefined) {
  const { signedIn } = useApp();
  return useQuery({ queryKey: eventKeys.me(eventId ?? ''), queryFn: () => eventsApi.me(eventId!), enabled: signedIn && !!eventId });
}

/** Reminder, waitlist and follow actions for an event page; each refreshes `useEventMe`. */
export function useEventActions(eventId: string, organiserId: string | null) {
  const qc = useQueryClient();
  const key = eventKeys.me(eventId);
  const patch = (fn: (m: EventMe) => EventMe) => qc.setQueryData<EventMe>(key, (m) => (m ? fn(m) : m));
  const opts = { invalidate: [key] };

  const remind = useApiMutation(({ kind, on }: { kind: 'on_sale' | 'before'; on: boolean }) => (on ? eventsApi.remind(eventId, kind) : eventsApi.unremind(eventId, kind)), {
    ...opts,
    onSuccess: (_d, v) => patch((m) => ({ ...m, reminders: { ...m.reminders, [v.kind]: v.on } })),
  });
  const waitlist = useApiMutation(({ optionId, on }: { optionId: string | null; on: boolean }) => (on ? eventsApi.joinWaitlist(eventId, optionId) : eventsApi.leaveWaitlist(eventId, optionId)), {
    ...opts,
    success: (_d, v) => (v.on ? 'You’re on the waitlist' : 'Left the waitlist'),
    onSuccess: (_d, v) => patch((m) => ({ ...m, waitlists: v.on ? [...m.waitlists, v.optionId] : m.waitlists.filter((w) => w !== v.optionId) })),
  });
  const follow = useApiMutation((on: boolean) => (on ? followApi.follow(organiserId!) : followApi.unfollow(organiserId!)), {
    ...opts,
    invalidate: [key, ['following']],
    success: (s) => (s.following ? 'Following' : 'Unfollowed'),
    onSuccess: (s) => patch((m) => ({ ...m, organiser: m.organiser ? { ...m.organiser, following: s.following, followers: s.followers } : m.organiser })),
  });
  return { remind, waitlist, follow };
}
