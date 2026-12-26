import type { BizDeal } from '@/api/services/bizCatalog';
import type { EventDoc, EventFields } from '@/api/services/bizEvents';
import { addDaysYmd, clock, fromYmd } from '@/lib/zone';

/* ---------- Deal editor (BizDealEdit) ---------- */

/** A deal is a percentage off, or a free extra (0% with the extra in its title). */
export type DealType = 'pct' | 'free';

export const DEAL_TYPES: { key: DealType; label: string }[] = [
  { key: 'pct', label: '% off' },
  { key: 'free', label: 'Free extra' },
];

/** The server needs a limit; this stands for "no limit" (the page only counts down the last 20). */
export const DEAL_NO_LIMIT = 10000;
export type Choice = { label: string; value: string | number };
export const DEAL_LIMITS: Choice[] = [
  { label: 'No limit', value: DEAL_NO_LIMIT },
  { label: 'First 20', value: 20 },
  { label: 'First 50', value: 50 },
  { label: 'First 100', value: 100 },
];

const dayMonth = (d: Date) => d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });
const endOfDay = (d: Date) => {
  d.setHours(23, 59, 0, 0);
  return d.toISOString();
};
const inDays = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return endOfDay(d);
};
const monthEnd = () => {
  const d = new Date();
  return endOfDay(new Date(d.getFullYear(), d.getMonth() + 1, 0));
};

/** "Ends 17 Dec". */
export const dealEndsText = (iso: string) => `Ends ${dayMonth(new Date(iso))}`;
/** End dates counted from today (the server needs one). */
export const dealEnds = (): Choice[] => [
  { label: '1 week', value: inDays(7) },
  { label: '2 weeks', value: inDays(14) },
  { label: 'End of month', value: monthEnd() },
  { label: '3 months', value: inDays(91) },
];
/** The choices, with the deal's own value first when it isn't one of them. */
export const withCurrent = (options: Choice[], current: Choice | null) => (current && !options.some((o) => o.value === current.value) ? [current, ...options] : options);

/** Stub text and default title for a deal draft. */
export const dealPreview = (type: DealType, raw: string) => {
  const v = raw.trim();
  return type === 'pct' ? { big: `${v || '0'}%`, small: 'off', title: `${v || '…'}% off any service` } : { big: 'FREE', small: 'extra', title: 'Free add-on with any booking' };
};

/** A deal as the Deals tab lists it. */
export function dealCard(d: BizDeal, now: Date) {
  const pct = d.discount_percentage ?? 0;
  return {
    big: pct ? `${pct}%` : d.price ? `A$${d.price}` : 'FREE',
    small: pct ? 'off' : d.price ? 'deal' : 'extra',
    ends: dealEndsText(d.valid_till),
    ended: new Date(d.valid_till) < now,
    claimed: d.current_redemptions ?? 0,
    used: d.verifiedRedemptions ?? 0,
  };
}

export const DEAL_TERMS = 'One per person. Show the QR in the app to redeem.';
export const DEAL_REDEEM_NOTE = 'Customers claim the deal in the app and show a QR you scan to redeem it. Each person can claim it once.';
export const DEAL_DESC_MIN = 10;

/* ---------- Event editor (BizEventEdit) ---------- */

export const EVENT_STEPS = ['Details', 'Date and venue', 'Tickets', 'Review'];
export const EVENT_CATEGORIES = ['Workshop', 'Class', 'Music', 'Community', 'Sport', 'Food & drink'];
/** Start times offered, as the server stores them. */
export const EVENT_TIMES = ['10:00', '13:00', '16:00', '18:00', '19:30'];
export const EVENT_LENGTHS: Choice[] = [
  { label: '1 hr', value: 1 },
  { label: '2 hrs', value: 2 },
  { label: '3 hrs', value: 3 },
  { label: 'All day', value: 0 },
];
export const EVENT_CAPS: Choice[] = [
  { label: '25', value: 25 },
  { label: '50', value: 50 },
  { label: '100', value: 100 },
  { label: 'No limit', value: 0 },
];
export const EVENT_SALES = ['Now', 'Schedule a presale'];
export const EVENT_KINDS = [
  { key: 'paid', title: 'Paid tickets', sub: 'Sell tickets in the app' },
  { key: 'free', title: 'Free registration', sub: 'Collect names and numbers' },
] as const;

/** Single choices under "More options", each saved to one field. */
export const EVENT_TICKET_OPTIONS = {
  max: { label: 'Tickets per order', sub: 'Stops bulk buying', options: [{ label: 'Up to 4', value: 4 }, { label: 'Up to 6', value: 6 }, { label: 'Up to 10', value: 10 }, { label: 'Up to 20', value: 20 }] },
  refund: { label: 'Refunds', sub: 'Shown at checkout', options: ['No refunds', 'Refunds up to 7 days before', 'Refunds up to 24 hrs before'].map((v) => ({ label: v, value: v })) },
  age: { label: 'Age', sub: 'Checked at the door', options: ['All ages', 'Ages 15 and over', 'Ages 18 and over'].map((v) => ({ label: v, value: v })) },
  rem: { label: 'Show tickets left', sub: 'Shows “Only 6 left” when it gets low', options: [{ label: 'Show', value: 1 }, { label: 'Hide', value: 0 }] },
} satisfies Record<string, { label: string; sub: string; options: Choice[] }>;
export type EventOptionKey = keyof typeof EVENT_TICKET_OPTIONS;

export const EVENT_FEE_NOTE = 'Buyers pay WHA’s booking fee (A$2 a ticket) and a 2.5% card surcharge at checkout. Ticket sales show in Earnings and are paid out after the event.';

/** "18:00" → "6:00 pm". */
export const fmtTime24 = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return Number.isFinite(h) ? clock(h, m || 0) : t;
};
const addHours = (t: string, n: number) => {
  const [h, m] = t.split(':').map(Number);
  const end = Math.min(h * 60 + (m || 0) + n * 60, 23 * 60 + 59);
  return `${String(Math.floor(end / 60)).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}`;
};
const hoursBetween = (a?: string, b?: string) => {
  const [ah, am] = (a ?? '').split(':').map(Number);
  const [bh, bm] = (b ?? '').split(':').map(Number);
  if (![ah, bh].every(Number.isFinite)) return 0;
  return Math.max(0, Math.round(((bh * 60 + (bm || 0) - ah * 60 - (am || 0)) / 60) * 2) / 2);
};

/** A ticket type in the editor; `id` keeps its sales when the event is saved. */
export type TicketType = { id?: string; name: string; price: number; qty: number; sold: number };

export type EventForm = {
  name: string;
  cat: string | null;
  about: string;
  /** "YYYY-MM-DD". */
  date: string;
  time: string;
  /** Hours; 0 is all day. */
  len: number;
  venue: string;
  address: string;
  kind: 'paid' | 'free';
  tix: TicketType[];
  presale: boolean;
  saleDate: string;
  /** Free spots; 0 is no limit. */
  cap: number;
  max: number;
  refund: string;
  age: string;
  showLeft: boolean;
};

/** The next weeks for the date strip, from today. */
export const eventDates = (from: string, days = 60) =>
  Array.from({ length: days }, (_, i) => {
    const ymd = addDaysYmd(from, i);
    const d = fromYmd(ymd);
    return { ymd, dow: d.toLocaleDateString('en-AU', { weekday: 'short' }), num: d.getDate(), mon: d.toLocaleDateString('en-AU', { month: 'short' }) };
  });

export const blankEvent = (today: string): EventForm => ({
  name: '',
  cat: null,
  about: '',
  date: addDaysYmd(today, 7),
  time: '18:00',
  len: 2,
  venue: '',
  address: '',
  kind: 'paid',
  tix: [],
  presale: false,
  saleDate: addDaysYmd(today, 1),
  cap: 50,
  max: 10,
  refund: 'No refunds',
  age: 'All ages',
  showLeft: true,
});

export function eventFormOf(e: EventDoc, today: string): EventForm {
  const opts = e.options ?? [];
  const sale = opts.map((o) => o.release_date ?? '').filter(Boolean).sort()[0] ?? '';
  return {
    name: e.title,
    cat: /^others?$/i.test(e.category ?? '') ? (e.category_name ?? null) : (e.category ?? null),
    about: e.description ?? '',
    date: e.dateRange?.from ?? addDaysYmd(today, 7),
    time: e.startTime || '18:00',
    len: e.endTime ? hoursBetween(e.startTime, e.endTime) : 0,
    venue: e.venue ?? '',
    address: e.location ?? '',
    kind: e.price_category === 'registration' ? 'free' : 'paid',
    tix: opts.map((o) => ({ id: o._id, name: o.name, price: o.price ?? 0, qty: o.capacity ?? 0, sold: o.sold ?? 0 })),
    presale: sale > today,
    saleDate: sale > today ? sale : addDaysYmd(today, 1),
    cap: e.registration_capacity ?? 0,
    max: e.max_tickets_per_request ?? 10,
    refund: e.refund_policy || 'No refunds',
    age: e.event_rules || 'All ages',
    showLeft: e.show_remaining_tickets !== false,
  };
}

/** Who the business is, for a new event's contact details and its place. */
export type EventHost = { name: string; city: string; email: string; phone: string; website: string };

/**
 * Everything the event routes take. An edit resets any field it doesn't send,
 * so the event's own contact details, promo codes and community go back as they are.
 */
export function eventFields(f: EventForm, e: EventDoc | null, host: EventHost, today: string): EventFields {
  const span = e?.dateRange?.from && e.dateRange.to ? Math.max(0, (fromYmd(e.dateRange.to).getTime() - fromYmd(e.dateRange.from).getTime()) / 86_400_000) : 0;
  const custom = !EVENT_CATEGORIES.includes(f.cat ?? '');
  return {
    title: f.name.trim(),
    description: f.about.trim(),
    category: custom ? 'Others' : (f.cat ?? ''),
    category_name: custom ? (f.cat ?? '') : '',
    venue: f.venue.trim(),
    location: f.address.trim(),
    location_tba: false,
    // Left out when unknown: the edit route refuses a city shorter than 2 letters.
    city: e?.city || host.city || undefined,
    ...(e?.community ? { community: e.community, community_name: e.community_name ?? '' } : {}),
    dateRange: { from: f.date, to: addDaysYmd(f.date, span) },
    startTime: f.time,
    endTime: f.len ? addHours(f.time, f.len) : '',
    price_category: f.kind === 'free' ? 'registration' : 'paid',
    ticket_link: '',
    options:
      f.kind === 'paid'
        ? f.tix.map((t) => {
            const was = e?.options?.find((o) => o._id && o._id === t.id);
            return { ...(t.id ? { _id: t.id } : {}), name: t.name, price: t.price, capacity: t.qty, release_date: f.presale ? f.saleDate : (was?.release_date && was.release_date <= today ? was.release_date : today), close_date: was?.close_date ?? '' };
          })
        : [],
    promo_codes: e?.promo_codes ?? [],
    registration_capacity: f.kind === 'free' && f.cap ? f.cap : null,
    max_tickets_per_request: f.max,
    show_remaining_tickets: f.showLeft,
    event_rules: f.age,
    refund_policy: f.refund,
    host_name: e?.host_name || host.name,
    support_details: e?.support_details ?? '',
    email: e ? (e.email ?? '') : host.email,
    phone_number: e ? (e.phone_number ?? '') : host.phone,
    website_link: e ? (e.website_link ?? '') : host.website,
  };
}

/** What's missing on each step (none: it can go on). */
export function eventStepOk(f: EventForm, step: number, hasCover: boolean) {
  if (step === 1) return !!(f.name.trim().length >= 2 && f.cat && f.about.trim().length >= 10 && hasCover);
  if (step === 2) return f.venue.trim().length >= 2 && f.address.trim().length >= 2;
  if (step === 3) return f.kind === 'free' || (f.tix.length > 0 && f.tix.every((t) => t.name.trim() && t.qty > 0));
  return true;
}
