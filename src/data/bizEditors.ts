/** A single-choice "More options" row: first option is the default. */
export type MoreOption = { key: string; label: string; sub?: string; options: string[] };

/* ---------- Deal editor (BizDealEdit) ---------- */

export type DealType = 'pct' | 'amt' | 'free' | 'first';

export const DEAL_TYPES: { key: DealType; label: string }[] = [
  { key: 'pct', label: '% off' },
  { key: 'amt', label: 'A$ off' },
  { key: 'free', label: 'Free extra' },
  { key: 'first', label: 'First visit' },
];

export const DEAL_ENDS: Record<string, string> = { '1 week': 'Ends 10 Dec', '2 weeks': 'Ends 17 Dec', 'End of month': 'Ends 31 Dec', 'No end date': 'Ongoing' };
export const DEAL_LIMITS = ['No limit', 'First 20', 'First 50', 'First 100'];

export const dealMoreOptions = (listed: boolean): MoreOption[] => [
  { key: 'applies', label: 'Applies to', sub: 'What the deal can be used on', options: listed ? ['All services', 'Remedial only', 'Relaxation only'] : ['All services', 'Haircuts only', 'Beard & shave only', 'Event tickets'] },
  { key: 'days', label: 'Valid on', sub: 'Use off-peak deals to fill quiet times', options: ['Any day', 'Weekdays only', 'Before 11 am', 'Weekends only'] },
  { key: 'start', label: 'Starts', sub: 'Schedule it ahead if you like', options: ['Now', 'Mon 7 Dec', 'Mon 14 Dec'] },
  { key: 'uses', label: 'Uses per customer', options: ['Once', 'Twice', 'Every visit'] },
  { key: 'combine', label: 'Combine with other offers', sub: 'Like points or another deal', options: ['No', 'Yes'] },
  { key: 'min', label: 'Minimum spend', options: ['None', 'A$30', 'A$50'] },
];

export const DEAL_USES_TEXT: Record<string, string> = {
  Once: 'Each customer can use this once.',
  Twice: 'Each customer can use this twice.',
  'Every visit': 'Customers can use this on every visit.',
};

/** Stub text, default title and default code for a deal draft. */
export const dealPreview = (type: DealType, raw: string, listed: boolean) => {
  const v = raw.trim();
  const big = type === 'pct' || type === 'first' ? `${v || '0'}%` : type === 'amt' ? `A$${v || '0'}` : 'FREE';
  const title =
    type === 'pct' ? `${v || '…'}% off any service` : type === 'amt' ? `A$${v || '…'} off your booking` : type === 'free' ? 'Free add-on with any booking' : `${v || '…'}% off your first visit`;
  const code = `WHA-${listed ? 'KRM' : 'FADE'}${type === 'free' ? 'FREE' : v}`;
  return { big, small: type === 'free' ? 'extra' : 'off', title, code };
};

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
