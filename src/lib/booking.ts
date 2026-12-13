import { useBusiness } from '@/api/hooks/useBusiness';
import { teamFor, type ProviderView } from '@/data/business';
import { fmtDay } from '@/data/catalog';
import { longDay } from '@/data/events';
import type { BookingDraft } from '@/store/AppStore';
import { useApp } from '@/store/AppStore';
import { clockIn, fromYmd } from './zone';

/** "A$1,400", or "A$53.90" with cents. */
export const aud = (n: number) => `A$${n.toLocaleString('en-AU', n % 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : undefined)}`;

/** "9:00 – 11:00 am" for a start and length, read in the business's zone. */
export function slotRange(startIso: string, mins: number, tz: string) {
  const a = clockIn(startIso, tz);
  const b = clockIn(new Date(new Date(startIso).getTime() + mins * 60_000), tz);
  return `${a.slice(-2) === b.slice(-2) ? a.slice(0, -3) : a} – ${b}`;
}

/** Everything the booking steps show, worked out from the draft and the business. */
export function bookingInfo(b: BookingDraft, p: ProviderView) {
  const svc = p.services.find((s) => s._id === b.serviceId);
  const item = p.groups.flatMap((g) => g.items).find((x) => x.id === b.serviceId);
  const team = teamFor(svc);
  const solo = team.length === 1;
  const proName = b.pro?.name ?? (solo ? team[0].name : 'Any professional');
  const mins = svc?.duration_type === 'not_fixed' ? 0 : svc?.base_duration || 60;
  const date = b.date ? fromYmd(b.date) : new Date();
  const total = item?.price ?? 0;
  const mode = svc?.payment_mode ?? 'venue';

  return {
    p,
    svc,
    item,
    team,
    solo,
    proName,
    mins,
    len: item?.dur ?? '',
    tz: p.tz,
    date,
    /** "Thursday, 3 December" */
    when: longDay(date),
    /** "Thu 3 Dec" */
    shortDate: fmtDay(date),
    /** "9:00 am" */
    start: b.slot ? clockIn(b.slot, p.tz) : '',
    range: b.slot ? (mins ? slotRange(b.slot, mins, p.tz) : clockIn(b.slot, p.tz)) : '',
    where: { label: p.place.title, sub: p.place.sub },
    policy: p.policy,
    total,
    /** How this service can be paid for. */
    payInApp: mode !== 'venue',
    payAtVenue: mode === 'venue' || mode === 'app_or_venue',
    deposit: mode === 'deposit' ? (svc?.deposit_percent ?? 20) : null,
    svcLabel: '1 service',
    lines: item ? [{ id: item.id, name: item.name, sub: item.dur, price: item.price }] : [],
  };
}

export type BookingInfo = ReturnType<typeof bookingInfo>;

/** The draft booking with its business (loading until the business is in). */
export function useBookingInfo() {
  const { booking } = useApp();
  const query = useBusiness(booking.businessId || undefined);
  return { query, b: query.data ? bookingInfo(booking, query.data) : null };
}
