import type { BizDeal } from '@/api/services/bizCatalog';

/** A single-choice "More options" row: first option is the default. */
export type MoreOption = { key: string; label: string; sub?: string; options: string[] };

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
export const EVENT_TIMES = ['10:00 am', '1:00 pm', '4:00 pm', '6:00 pm', '7:30 pm'];
export const EVENT_LENGTHS = ['1 hr', '2 hrs', '3 hrs', 'All day'];
export const EVENT_CAPS = ['25', '50', '100', 'No limit'];
export const EVENT_SALES = ['Now', 'Schedule a presale'];
export const EVENT_KINDS = [
  { key: 'paid', title: 'Paid tickets', sub: 'Sell tickets in the app' },
  { key: 'free', title: 'Free registration', sub: 'Collect names and numbers' },
] as const;
export const EVENT_BIZ_ADDRESS = 'Fade Theory Barbers, 24 Lathlain St, Belconnen ACT';
export const EVENT_PRESALE = 'Fri 11 Dec';

export type TicketType = { name: string; price: number; qty: number };
export const EVENT_TICKETS: TicketType[] = [
  { name: 'General admission', price: 45, qty: 20 },
  { name: 'Early bird', price: 35, qty: 4 },
];

/** Next 14 days from Thu 3 Dec for the date strip. */
const STRIP_DOW = ['Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed'];
export const EVENT_DATES = Array.from({ length: 14 }, (_, i) => {
  const d = new Date(2026, 11, 3 + i);
  return { dow: STRIP_DOW[i % 7], num: d.getDate(), mon: d.getMonth() === 11 ? 'Dec' : 'Jan' };
});

export const EVENT_REPEAT: MoreOption = { key: 'rep', label: 'Repeats', sub: 'Create a series with one setup', options: ['Doesn’t repeat', 'Weekly', 'Fortnightly', 'Monthly'] };
export const EVENT_TICKET_OPTIONS: MoreOption[] = [
  { key: 'max', label: 'Tickets per order', sub: 'Stops bulk buying', options: ['Up to 4', 'Up to 6', 'Up to 10', 'No limit'] },
  { key: 'refund', label: 'Refunds', sub: 'Shown at checkout', options: ['No refunds', 'Up to 7 days before', 'Up to 24 hrs before'] },
  { key: 'age', label: 'Age', sub: 'Checked at the door', options: ['All ages', '15+', '18+'] },
  { key: 'vis', label: 'Who can find it', sub: 'Private events only show to people with the link', options: ['Public in WHA', 'Private link only'] },
  { key: 'rem', label: 'Show tickets left', sub: 'Shows “Only 6 left” when it gets low', options: ['Show', 'Hide'] },
];
export const EVENT_FEE_NOTE = 'WHA takes a small fee per paid ticket. Payouts go to your bank 2 business days after the event.';
