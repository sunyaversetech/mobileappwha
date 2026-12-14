import type { ImageSource } from '@/assets/images';
import type { ApiEvent, ApiEventOption } from '@/api/services/events';
import type { IconName } from '@/theme';
import { MONTHS, MONTHS_LONG, WEEKDAYS, fmtTime, type Ticketing } from './catalog';
import { CATEGORY_ICON } from './feed';
import type { Deal } from './promos';
import { plural } from '@/lib/text';

/** An app-only deal attached to an event (EventDetail › Deals). */
export type EventDeal = Deal;

/** One ticket type on the Tickets step. */
export type TicketTier = { id: string; name: string; note: string; price: number; tag?: string; soldOut?: boolean; notYet?: boolean };

export type Organiser = { id: string | null; name: string; meta: string; bio: string; phone: string; email: string; image: string | null };

/** The event itself, in the shape the event screens use. */
export type EventView = {
  /** Database id (reminders, waitlists, pricing, saving). */
  id: string;
  /** Route key: the event's slug (`/event/[id]`, `/tickets/[id]`, `/register/[id]`). */
  key: string;
  title: string;
  img?: ImageSource;
  focusY?: number;
  icon: IconName;
  type: string;
  start: Date;
  end: Date;
  ticketing: Ticketing;
};

/** Everything EventDetail and the ticket flow show for one event. */
export type EventInfo = {
  ev: EventView;
  mode: Ticketing;
  kicker: string;
  metaLine: string;
  dateLine: string;
  /** "Mon, 14 Dec · 6:00 pm" */
  shortDate: string;
  /** "Mon 14 Dec 2026 · 6:00 pm" */
  longDate: string;
  timeLine: string;
  venue: string;
  placeLine: string;
  address: string;
  /** The venue hasn't been announced (no address to map). */
  tba: boolean;
  lat: number | null;
  lng: number | null;
  desc: string;
  rules: string;
  priceLabel: string;
  ctaTop: string;
  ctaMain: string;
  ages: string;
  entry: string;
  refunds: string;
  policy: string;
  organiser: Organiser;
  partner?: string;
  ticketLink: string | null;
  saleDate?: string;
  saleAt?: Date;
  spotsLeft?: number;
  /** Registration is full (free events). */
  full: boolean;
  salesPaused: boolean;
  cancelled: boolean;
  maxTickets: number;
  deals: EventDeal[];
  tiers: TicketTier[];
};

export const fmtMoney = (n: number) => `A$${n.toFixed(2)}`;

/** "Monday, 14 December" */
export const longDay = (d: Date) => `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS_LONG[d.getMonth()]}`;

const saleCopy = (d: Date) => `${WEEKDAYS[d.getDay()].slice(0, 3)}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;

/** Count-down boxes for a pre-sale ("2 days · 16 hrs · 30 mins"). */
export const countdown = (to: Date, from: Date = new Date()) => {
  const mins = Math.max(0, Math.round((to.getTime() - from.getTime()) / 60000));
  return [
    { n: String(Math.floor(mins / 1440)), u: 'days' },
    { n: String(Math.floor((mins % 1440) / 60)), u: 'hrs' },
    { n: String(mins % 60), u: 'mins' },
  ];
};

/** "2026-12-14" + "18:30" › a local Date. */
export function localDate(day: string | undefined, time?: string | null): Date {
  const [y, m, d] = (day ?? '').slice(0, 10).split('-').map(Number);
  const [hh, mm] = (time ?? '').split(':').map(Number);
  if (!y || !m || !d) return new Date(NaN);
  return new Date(y, m - 1, d, Number.isFinite(hh) ? hh : 0, Number.isFinite(mm) ? mm : 0);
}

const todayKey = () => {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
};

const remaining = (o: ApiEventOption) => (o.capacity == null ? Infinity : o.capacity - (o.sold ?? 0) - (o.held ?? 0));
const hostOf = (url?: string | null) => {
  const m = url?.match(/^https?:\/\/(?:www\.)?([^/]+)/i);
  return m ? m[1] : 'the ticket seller';
};

/** API event › the design's event info. */
export function toEventInfo(e: ApiEvent): EventInfo {
  const today = todayKey();
  const start = localDate(e.dateRange?.from, e.startTime);
  const endDay = localDate(e.dateRange?.to ?? e.dateRange?.from, e.endTime ?? e.startTime);
  const end = endDay.getTime() > start.getTime() ? endDay : new Date(start.getTime() + 3 * 3600_000);
  const options = e.options ?? [];
  const open = options.filter((o) => !(o.close_date && String(o.close_date).slice(0, 10) < today));
  const released = open.filter((o) => !o.release_date || String(o.release_date).slice(0, 10) <= today);
  const upcoming = open
    .filter((o) => o.release_date && String(o.release_date).slice(0, 10) > today)
    .map((o) => String(o.release_date).slice(0, 10))
    .sort();
  const presale = e.price_category === 'paid' && options.length > 0 && released.length === 0 && upcoming.length > 0;
  const mode: Ticketing = e.price_category === 'external' ? 'external' : e.price_category === 'registration' ? 'registration' : presale ? 'presale' : 'paid';
  const saleAt = presale ? localDate(upcoming[0], '09:00') : undefined;
  const showLeft = e.show_remaining_tickets !== false;

  const tiers: TicketTier[] = options.map((o) => {
    const left = remaining(o);
    const notYet = !!o.release_date && String(o.release_date).slice(0, 10) > today;
    const closed = !!o.close_date && String(o.close_date).slice(0, 10) < today;
    const soldOut = !notYet && (closed || left <= 0);
    return {
      id: o._id,
      name: o.name ?? 'Ticket',
      note: notYet ? `On sale ${saleCopy(localDate(String(o.release_date)))}` : closed ? 'Sales have closed' : showLeft && left <= 10 ? `${left} left` : 'Entry to the event',
      price: o.price ?? 0,
      tag: soldOut ? 'Sold out' : notYet ? 'Coming soon' : showLeft && left <= 10 ? 'Few left' : undefined,
      soldOut,
      notYet,
    };
  });
  const prices = tiers.filter((t) => !t.soldOut && !t.notYet).map((t) => t.price);
  const from = prices.length ? Math.min(...prices) : (options[0]?.price ?? 0);
  const city = e.city_name || e.city || e.user?.city || '';
  const venue = e.location_tba ? 'Venue to be announced' : e.venue || e.location?.split(',')[0] || 'Venue';
  const type = e.category_name || e.category || 'Event';
  const dow = WEEKDAYS[start.getDay()] ?? '';
  const dayMon = `${start.getDate()} ${MONTHS[start.getMonth()] ?? ''}`;
  const partner = mode === 'external' ? hostOf(e.ticket_link) : undefined;
  const capacity = e.registration_capacity ?? null;
  const spotsLeft = mode === 'registration' && capacity != null ? Math.max(0, capacity - (e.registration_sold ?? 0)) : undefined;
  const organiserName = e.user?.business_name || e.user?.name || e.host_name || 'The organiser';
  const defaultPolicy =
    mode === 'external'
      ? `Refunds are set by ${partner}.`
      : mode === 'registration'
        ? 'Free event. You can cancel your spot anytime before it starts.'
        : 'Refunds follow the organiser’s policy. Contact the organiser about changes to your order.';
  const ages = /\b18\s*\+|over 18|adults only/i.test(`${e.event_rules ?? ''} ${e.description ?? ''}`) ? '18+ (photo ID required)' : 'All ages';

  return {
    ev: {
      id: e._id,
      key: e.slug || e._id,
      title: e.title,
      img: e.image || undefined,
      icon: CATEGORY_ICON[(e.category ?? '').toLowerCase()] ?? 'ticket',
      type,
      start,
      end,
      ticketing: mode,
    },
    mode,
    kicker: type,
    metaLine: [type, city].filter(Boolean).join(' · '),
    dateLine: `${dow}, ${dayMon} ${start.getFullYear()}`,
    shortDate: `${dow.slice(0, 3)}, ${dayMon} · ${fmtTime(start)}`,
    longDate: `${dow.slice(0, 3)} ${dayMon} ${start.getFullYear()} · ${fmtTime(start)}`,
    timeLine: `${fmtTime(start)} – ${fmtTime(end)}`,
    venue,
    placeLine: city,
    address: e.location_tba ? 'To be announced' : e.location || [venue, city].filter(Boolean).join(', '),
    tba: !!e.location_tba,
    lat: e.latitude ?? null,
    lng: e.longitude ?? null,
    desc: e.description || e.title,
    rules: e.event_rules ?? '',
    priceLabel: mode === 'external' ? `Set by ${partner}` : mode === 'registration' ? 'Free' : `From ${fmtMoney(from)}`,
    ctaTop:
      mode === 'external'
        ? 'Tickets sold by'
        : mode === 'registration'
          ? spotsLeft != null
            ? `Free · ${plural(spotsLeft, 'spot')} left`
            : 'Free · registration required'
          : presale && saleAt
            ? `On sale ${saleCopy(saleAt)}`
            : 'Tickets on sale',
    ctaMain: mode === 'external' ? (partner ?? '') : mode === 'registration' ? 'Free' : `From ${fmtMoney(from)}`,
    ages,
    entry: mode === 'external' ? 'Partner e-ticket' : mode === 'registration' ? 'Free registration · QR at the door' : 'Mobile ticket · QR in Activity',
    refunds: mode === 'external' ? `Set by ${partner}` : mode === 'registration' ? 'Cancel your spot anytime' : e.refund_policy ? 'See the refund policy' : 'Set by the organiser',
    policy: e.refund_policy || defaultPolicy,
    organiser: {
      id: e.user?._id ?? null,
      name: organiserName,
      meta: e.user?.city ?? city,
      bio: e.support_details || `${organiserName} hosts events on What’s Happening Australia.`,
      phone: e.phone_number ?? '',
      email: e.email || e.user?.email || '',
      image: e.user?.image ?? null,
    },
    partner,
    ticketLink: e.ticket_link ?? null,
    saleDate: saleAt ? saleCopy(saleAt) : undefined,
    saleAt,
    spotsLeft,
    full: spotsLeft === 0,
    salesPaused: !!e.sales_paused,
    cancelled: !!e.cancelled_at,
    maxTickets: e.max_tickets_per_request || MAX_TICKETS,
    deals: [],
    tiers,
  };
}

/** "2 × Early bird VIP, 1 × General admission" style summary of a cart. */
export function cartLines(info: EventInfo, qty: Record<string, number>) {
  return info.tiers
    .filter((t) => (qty[t.id] ?? 0) > 0)
    .map((t) => ({ id: t.id, n: qty[t.id], name: t.name, each: t.price, amt: t.price * qty[t.id] }));
}

export const MAX_TICKETS = 10;
/** Server-side ticket holds last five minutes once the card step starts. */
export const HOLD_MS = 5 * 60 * 1000;
/** Service booking holds (book/time). */
export const holdDeadline = (ms = 10 * 60 * 1000) => Date.now() + ms;

export const ticketCount = (qty: Record<string, number>) => Object.values(qty).reduce((a, n) => a + n, 0);
export const ticketsLabel = (n: number) => plural(n, 'ticket');
export const peopleLabel = (n: number) => (n === 1 ? '1 person' : `${n} people`);
