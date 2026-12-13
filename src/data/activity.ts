import type { Href } from 'expo-router';
import type { BookingCard, BookingStatus } from '@/api/services/bookings';
import type { MyTicket } from '@/api/services/tickets';
import type { ImageSource } from '@/assets/images';
import { clockIn, fromYmd } from '@/lib/zone';
import type { IconName } from '@/theme';
import { MONTHS_LONG, dayOffset, fmtDay } from './catalog';
import { ticketsLabel, toEventInfo } from './events';

export type ActivityType = 'Tickets' | 'Bookings';

/** One row in Activity (an event order or a booking). */
export type ActivityEntry = {
  id: string;
  up: boolean;
  grp: string;
  type: ActivityType;
  kind: string;
  status: string;
  title: string;
  meta: string;
  img?: ImageSource | null;
  focusY?: number;
  /** Category icon shown when there is no image. */
  icon?: IconName;
  href: Href;
  /** When it starts (sorting). */
  at?: number;
  /** Ids a link to this entry may end in (order id, pass codes, booking id). */
  refs?: string[];
  /** "Next up" card copy. */
  when?: string;
  cta?: string;
  /** Book-again target (past items) and its label. */
  again?: Href;
  againLabel?: string;
  /** Business to review (completed bookings). */
  rid?: string;
  /** Stars already given. */
  given?: number;
  cancelled?: boolean;
};

export const JUST_BOOKED = 'Just booked';
const DEAD: BookingStatus[] = ['cancelled', 'no_show', 'refunded'];

/** "Today", "Tomorrow", else "Mon 14 Dec". */
const whenWord = (day: Date, now: Date) => {
  const n = dayOffset(day, now);
  return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : fmtDay(day);
};

/** "This week" / "Later" ahead; the month (and year, if not this one) behind. */
const groupOf = (day: Date, up: boolean, now: Date) => {
  if (up) return dayOffset(day, now) < 7 ? 'This week' : 'Later';
  const month = MONTHS_LONG[day.getMonth()];
  return day.getFullYear() === now.getFullYear() ? month : `${month} ${day.getFullYear()}`;
};

/** A booking from `/bookings`; `up` says which list it came from. */
export function bookingEntry(b: BookingCard, up: boolean, now = new Date()): ActivityEntry {
  const day = fromYmd(b.date);
  const dead = DEAD.includes(b.status);
  return {
    id: `b-${b.id}`,
    refs: [b.id],
    at: Date.parse(b.start_time),
    up,
    grp: groupOf(day, up, now),
    type: 'Bookings',
    kind: 'Booking',
    status: b.status_label,
    title: b.service_name,
    meta: [fmtDay(day), up ? clockIn(b.start_time, b.timezone) : null, b.business?.name].filter(Boolean).join(' · '),
    img: b.business?.image ?? null,
    icon: 'calendar',
    href: `/booking/${b.id}`,
    when: whenWord(day, now),
    cta: 'View booking',
    again: b.business ? `/provider/${b.business.id}` : undefined,
    againLabel: 'Book again',
    rid: b.status === 'completed' && b.business ? b.business.id : undefined,
    cancelled: dead,
  };
}

/** An event order or free registration from `/api/tickets`. */
export function ticketEntry(t: MyTicket, now = new Date()): ActivityEntry {
  const info = toEventInfo(t.event);
  const { ev } = info;
  const live = t.status === 'active';
  const up = live && ev.end.getTime() > now.getTime();
  const n = t.passes.length;
  return {
    id: `t-${t.id}`,
    refs: [t.id, ...t.passes.map((p) => p.code)],
    at: ev.start.getTime(),
    up,
    grp: groupOf(ev.start, up, now),
    type: 'Tickets',
    kind: t.kind === 'registration' ? 'Free registration' : 'Event ticket',
    status: t.status === 'refunded' ? 'Refunded' : t.status === 'cancelled' ? 'Cancelled' : ticketsLabel(n),
    title: ev.title,
    meta: [info.shortDate, info.venue].filter(Boolean).join(' · '),
    img: ev.img,
    focusY: ev.focusY,
    icon: ev.icon,
    href: `/ticket/${t.id}`,
    when: whenWord(ev.start, now),
    cta: n === 1 ? 'View ticket' : 'View tickets',
    again: `/event/${ev.key}`,
    againLabel: 'View event',
    cancelled: !live,
  };
}

const refOf = (href: Href) => (typeof href === 'string' ? (href.split('/').pop() ?? '') : '');

/**
 * Upcoming or past rows, soonest (or latest) first. Upcoming puts what was
 * booked this session on top as "Just booked"; until the server lists one,
 * its local entry stands in while the lists refresh.
 */
export function buildActivity(
  src: { tickets: MyTicket[]; bookings: BookingCard[]; up: boolean; justBooked: ActivityEntry[]; syncing: boolean },
  now = new Date(),
): ActivityEntry[] {
  const rows = [...src.tickets.map((t) => ticketEntry(t, now)), ...src.bookings.map((b) => bookingEntry(b, src.up, now))]
    .filter((r) => r.up === src.up)
    .sort((a, b) => (src.up ? 1 : -1) * ((a.at ?? 0) - (b.at ?? 0)));
  if (!src.up) return rows;
  const just = src.justBooked.flatMap((local) => {
    const live = rows.find((r) => r.refs?.includes(refOf(local.href)));
    return live ? [live] : src.syncing ? [local] : [];
  });
  const taken = new Set(just.map((x) => x.id));
  return [...just.map((x) => ({ ...x, grp: JUST_BOOKED })), ...rows.filter((r) => !taken.has(r.id))];
}
