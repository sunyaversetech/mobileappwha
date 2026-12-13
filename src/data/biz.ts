import type { Href } from 'expo-router';
import type { BusinessSummary } from '@/api/services/auth';
import type { Pause } from '@/api/services/biz';
import type { BizBooking, BizTag, Block } from '@/api/services/bizBookings';
import type { Guest, OrganiserEvent } from '@/api/services/bizEvents';
import type { ImageKey } from '@/assets/images';
import { aud } from '@/lib/booking';
import { addDaysYmd, atZone, clockIn, ymdIn } from '@/lib/zone';
import type { BizPause, PauseKind } from '@/store/AppStore';
import { colors, palette, type IconName } from '@/theme';

/** Which business dashboard is showing: takes bookings, list only, or a new unverified business. */
export type BizMode = 'takes' | 'listed' | 'new';

/** A business's dashboard: `new` until it's live (legacy businesses always were), then by booking model. */
export const modeOf = (b: Pick<BusinessSummary, 'status' | 'legacy' | 'booking_model'> | null): BizMode =>
  !b ? 'takes' : b.status !== 'live' && !b.legacy ? 'new' : b.booking_model === 'listed' ? 'listed' : 'takes';

/** The two sample businesses (the new one comes from Add a business). */
export const BIZ: Record<Exclude<BizMode, 'new'>, { name: string; img: ImageKey; serviceId: string }> = {
  takes: { name: 'Fade Theory Barbers', img: 'barberShop', serviceId: 's5' },
  listed: { name: 'Kingston Remedial Massage', img: 'massageStudio', serviceId: 's9' },
};

export const BIZ_WEEK = '30 Nov – 6 Dec';

export type BizStat = { icon: IconName; label: string; value: string; trend: string; href: Href };

export const HOME_STATS: Record<BizMode, BizStat[]> = {
  takes: [
    { icon: 'cash', label: 'Earnings', value: 'A$1,240', trend: '+12% vs last week', href: '/biz/earnings' },
    { icon: 'calendar', label: 'Bookings', value: '28', trend: '+4 vs last week', href: '/bookings' },
    { icon: 'star', label: 'Rating', value: '4.6', trend: '213 reviews', href: '/biz/reports' },
    { icon: 'eye', label: 'Page views', value: '1,032', trend: '+21% vs last week', href: '/biz/reports' },
  ],
  listed: [
    { icon: 'eye', label: 'Page views', value: '486', trend: '+18% vs last week', href: '/biz/reports' },
    { icon: 'external', label: 'Website taps', value: '74', trend: '+9% vs last week', href: '/biz/reports' },
    { icon: 'phone', label: 'Calls', value: '21', trend: 'Same as last week', href: '/biz/reports' },
    { icon: 'tag', label: 'Deals redeemed', value: '12', trend: '+5 this week', href: { pathname: '/catalog', params: { tab: 'Deals' } } },
  ],
  new: [
    { icon: 'eye', label: 'Page views', value: '0', trend: 'Goes live after verification', href: '/biz-setup' },
    { icon: 'calendar', label: 'Bookings', value: '0', trend: '—', href: '/biz-setup' },
    { icon: 'heart', label: 'Saves', value: '0', trend: '—', href: '/biz-setup' },
    { icon: 'tag', label: 'Deal claims', value: '0', trend: '—', href: '/biz-setup' },
  ],
};

export const HOME_ACTIONS: Record<BizMode, { label: string; icon: IconName; href: Href }[]> = {
  takes: [
    { label: 'Scan QR', icon: 'qr', href: '/scan' },
    { label: 'New deal', icon: 'tag', href: '/biz/deal-edit' },
    { label: 'Block time', icon: 'clock', href: { pathname: '/bookings', params: { block: '1' } } },
    { label: 'Add service', icon: 'plus', href: '/catalog' },
  ],
  listed: [
    { label: 'Scan deal', icon: 'qr', href: '/scan' },
    { label: 'New deal', icon: 'tag', href: '/biz/deal-edit' },
    { label: 'Edit hours', icon: 'clock', href: { pathname: '/biz/settings', params: { view: 'hours' } } },
    { label: 'Add photos', icon: 'plus', href: { pathname: '/biz/settings', params: { view: 'photos' } } },
  ],
  new: [
    { label: 'Add service', icon: 'plus', href: '/catalog' },
    { label: 'New event', icon: 'calendar', href: '/biz/event-edit' },
    { label: 'New deal', icon: 'tag', href: '/biz/deal-edit' },
    { label: 'Add photos', icon: 'camera', href: '/biz-setup' },
  ],
};

/** "Finish your page" checklist on the home of a live business. */
export const PAGE_TASKS: Record<Exclude<BizMode, 'new'>, { label: string; done: boolean; href: Href }[]> = {
  takes: [
    { label: 'Business details', done: true, href: { pathname: '/biz/settings', params: { view: 'details' } } },
    { label: 'Services and prices', done: true, href: '/catalog' },
    { label: 'Team and hours', done: true, href: '/biz/team' },
    { label: 'Payouts', done: true, href: '/biz/earnings' },
    { label: 'Portfolio photos', done: false, href: { pathname: '/biz/settings', params: { view: 'photos' } } },
  ],
  listed: [
    { label: 'Business details', done: true, href: { pathname: '/biz/settings', params: { view: 'details' } } },
    { label: 'Website and phone', done: true, href: { pathname: '/biz/settings', params: { view: 'details' } } },
    { label: 'Photos and portfolio', done: false, href: { pathname: '/biz/settings', params: { view: 'photos' } } },
    { label: 'Opening hours', done: false, href: { pathname: '/biz/settings', params: { view: 'hours' } } },
    { label: 'First deal', done: false, href: '/biz/deal-edit' },
  ],
};

export const LATEST_REVIEW: Record<Exclude<BizMode, 'new'>, { text: string; who: string }> = {
  takes: { text: 'Jay is a legend. Cleanest fade I’ve had in Canberra and he was right on time.', who: 'Liam T. · Skin fade · Yesterday · Verified booking' },
  listed: { text: 'Best remedial massage in Kingston. Booked through their site after finding them on WHA.', who: 'Mei L. · 2 days ago' },
};

/* ---------- Bookings ---------- */

export type BizBookingStatus = BizTag;

/** Status pill per booking state. */
export const BOOKING_TAG: Record<BizBookingStatus, { label: string; bg: string; fg: string }> = {
  request: { label: 'Request', bg: colors.surfaceTint, fg: colors.link },
  in: { label: 'Checked in', bg: colors.successSoft, fg: colors.successStrong },
  next: { label: 'Next', bg: colors.surfaceSelected, fg: colors.ink },
  ok: { label: 'Confirmed', bg: colors.surfaceMuted, fg: colors.inkSoft },
  done: { label: 'Done', bg: colors.surfaceMuted, fg: colors.inkSoft },
  cancel: { label: 'Cancelled', bg: colors.surfaceMuted, fg: colors.inkFaint },
  noshow: { label: 'No-show', bg: colors.surfaceMuted, fg: colors.inkFaint },
  moved: { label: 'Time change sent', bg: colors.surfaceSelected, fg: colors.ink },
  bcancel: { label: 'Cancelled by you', bg: colors.surfaceMuted, fg: colors.inkFaint },
};

/* ---------- Pause bookings ---------- */

/** The four ways to pause, with when bookings come back (counted from `now`). */
export const pauseOptions = (now = new Date()): { key: PauseKind; label: string; short: string; sub: string }[] => [
  { key: 'today', label: 'For the rest of today', short: 'Rest of today', sub: 'Back on tomorrow morning' },
  { key: 'tomorrow', label: 'Today and tomorrow', short: 'Today and tomorrow', sub: `Back on ${fmtIso(toIso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2)))}` },
  { key: 'custom', label: 'Custom days', short: 'Custom days', sub: 'Pick the dates' },
  { key: 'indef', label: 'Until I turn it back on', short: 'Until I resume', sub: 'You resume when you’re ready' },
];

/** Business-side today: the first day the date pickers offer. */
export const bizToday = () => new Date();

/** A fresh pause choice: the rest of today, with a custom range of today to two days on. */
export const pauseDraft = (now = new Date()): BizPause => ({ kind: 'today', from: toIso(now), to: toIso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2)) });

/** The pause as the business API takes it (the server works out today and tomorrow). */
export const pausePatch = (p: BizPause) => (p.kind === 'custom' ? { kind: p.kind, from: p.from, to: p.to } : { kind: p.kind });

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-12-07" › Date (local). */
export const isoDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};
/** Date › "2026-12-07". */
export const toIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** "2026-12-07" › "Mon 7 Dec". */
export const fmtIso = (iso: string) => {
  const d = isoDate(iso);
  return `${DOW[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`;
};

/** How long bookings are paused for, in words (dates are the business's own). */
export const pauseText = (p: Pause) =>
  ({ today: 'Until the end of today', tomorrow: 'Until the end of tomorrow', indef: 'Until you turn bookings back on', custom: `${fmtIso(p.from.slice(0, 10))} – ${fmtIso((p.to ?? p.from).slice(0, 10))}` })[p.kind];

/* ---------- Setup ---------- */

export const SETUP_ITEMS: { key: 'basic' | 'contact' | 'photos' | 'payout' | 'id'; title: string; hint: string; icon: IconName; optional?: boolean }[] = [
  { key: 'basic', title: 'Business info', hint: '', icon: 'home' },
  { key: 'contact', title: 'Contact details & ABN', hint: 'Phone, email and ABN', icon: 'phone' },
  { key: 'photos', title: 'Photos & description', hint: 'At least 3 photos and a short intro', icon: 'camera' },
  { key: 'payout', title: 'Payouts', hint: 'Only needed to take paid bookings', icon: 'cash', optional: true },
  { key: 'id', title: 'Owner ID', hint: 'Driver licence or passport', icon: 'idCard' },
];

/** Steps that must be done to request verification. */
export const SETUP_REQUIRED = SETUP_ITEMS.filter((i) => !i.optional).map((i) => i.key);

/* ---------- Add a business ---------- */

export const BIZ_CITIES = ['Canberra', 'Sydney', 'Melbourne', 'Brisbane', 'Newcastle', 'Adelaide', 'Perth', 'Other'];

export const BIZ_CATEGORIES: { label: string; icon: IconName }[] = [
  { label: 'Beauty & wellness', icon: 'drop' },
  { label: 'Hair & barber', icon: 'scissors' },
  { label: 'Home services', icon: 'home' },
  { label: 'Cleaning', icon: 'cleaning' },
  { label: 'Lessons & classes', icon: 'graduation' },
  { label: 'Sports & fitness', icon: 'activity' },
  { label: 'Photography', icon: 'camera' },
  { label: 'Music & events', icon: 'music' },
  { label: 'Food & drink', icon: 'utensils' },
  { label: 'Arts & culture', icon: 'palette' },
  { label: 'Religious & spiritual', icon: 'temple' },
  { label: 'Other', icon: 'plus' },
];

export const BIZ_MODES: { key: 'venue' | 'mobile'; title: string; sub: string; icon: IconName }[] = [
  { key: 'venue', title: 'At my location', sub: 'Shop, studio, venue or office', icon: 'location' },
  { key: 'mobile', title: 'I go to them', sub: 'Mobile service across a city', icon: 'directions' },
];

/* ---------- Bookings tab ---------- */

/** Day strip parts for a business-local "YYYY-MM-DD": "Thu", "3", "Thu 3 Dec". */
export const dayParts = (iso: string) => {
  const d = isoDate(iso);
  return { dow: DOW[d.getDay()], num: String(d.getDate()), label: fmtIso(iso) };
};

export const bookingPrice = (b: Pick<BizBooking, 'price'>) => aud(b.price);

/** How the booking is paid, for its details. */
export const paymentText = (b: BizBooking) => {
  const deal = b.payment?.deal ? ` · promo ${b.payment.deal.code}` : '';
  return `${bookingPrice(b)} · ${b.paid_in_app ? 'Paid in app' : 'Pays at the venue'}${deal}`;
};

/** The request card's lines. */
export const requestLines = (b: BizBooking) => ({
  who: `${b.customer.name} · ${b.service.name}`,
  line: [fmtIso(b.date), b.time_text, b.team_member?.name, bookingPrice(b)].filter(Boolean).join(' · '),
  note: b.note ? `“${b.note}”` : null,
});

/** What the request card says once answered. */
export const requestDoneText = (b: BizBooking, accepted: boolean) =>
  accepted
    ? `Accepted. ${b.customer.name} is booked for ${fmtIso(b.date)} at ${b.time_text}${b.paid_in_app ? ' and their card has been charged' : ''}.`
    : `Declined. ${b.customer.name} was told${b.paid_in_app ? ' and their card was not charged' : ''}.`;

/** What the booking sheet says once a booking is no longer actionable. */
export function bookingDoneNote(b: BizBooking): string {
  const reason = b.cancellation?.reason ? ` Reason: ${b.cancellation.reason}.` : '';
  switch (b.tag) {
    case 'in':
      return b.paid_in_app ? 'Checked in. Payment is released to you after the appointment.' : 'Checked in. Take payment when you’re done.';
    case 'done':
      return b.paid_in_app ? 'Done. Payment is released to you.' : 'Done.';
    case 'cancel':
      return `Cancelled by the customer.${b.paid_in_app ? ' Refund sent automatically.' : ''}${reason}`;
    case 'bcancel':
      return `Cancelled by you.${b.paid_in_app ? ' Full refund sent to the customer.' : ''}${reason}`;
    case 'noshow':
      return 'Marked as a no-show. Your no-show policy applies.';
    case 'moved':
      return b.proposal ? `Waiting for the customer to accept ${fmtIso(b.proposal.date)} at ${b.proposal.time_text}.` : 'Waiting for the customer to accept the new time.';
    default:
      return '';
  }
}

export const QUICK_MESSAGES = ['Running 10 minutes late, sorry!', 'Can you come 15 minutes earlier?', 'Please arrive 5 minutes early', 'Thanks for coming in!'] as const;
export const BIZ_CANCEL_REASONS = ['Barber is sick', 'Shop closed', 'Double booked', 'Customer asked'] as const;

/** Block-time choices; "Pick dates" asks for a range of whole days. */
export const BLOCK_OPTIONS = ['Rest of today', 'Lunch 12–1 pm', 'Tomorrow', 'Pick dates'] as const;
export type BlockOption = (typeof BLOCK_OPTIONS)[number];
/** Longest block the server takes. */
export const BLOCK_MAX_DAYS = 31;

/**
 * Start and end of a block in the business's zone. `today` is its local date;
 * `range` is used for "Pick dates" (whole days, end inclusive). Null when the
 * time has already passed.
 */
export function blockSpan(opt: BlockOption, today: string, tz: string, range: { from: string; to: string }, now = new Date()) {
  const span = (a: Date, b: Date) => (b > now ? { start_time: (a > now ? a : now).toISOString(), end_time: b.toISOString() } : null);
  const tomorrow = addDaysYmd(today, 1);
  if (opt === 'Rest of today') return span(now, atZone(tomorrow, 0, 0, tz));
  if (opt === 'Lunch 12–1 pm') return span(atZone(today, 12, 0, tz), atZone(today, 13, 0, tz));
  if (opt === 'Tomorrow') return span(atZone(tomorrow, 0, 0, tz), atZone(addDaysYmd(tomorrow, 1), 0, 0, tz));
  return span(atZone(range.from, 0, 0, tz), atZone(addDaysYmd(range.to, 1), 0, 0, tz));
}

/** "Lunch 12–1 pm" stops being offered once it's over. */
export const blockOptions = (today: string, tz: string, now = new Date()) => BLOCK_OPTIONS.filter((o) => o === 'Pick dates' || !!blockSpan(o, today, tz, { from: today, to: today }, now));

/** Whether a block covers part of a business-local date. */
export const blockOn = (b: Block, date: string, tz: string) => ymdIn(new Date(b.start_time), tz) <= date && ymdIn(new Date(new Date(b.end_time).getTime() - 1), tz) >= date;

/** "12:00 pm – 1:00 pm", or "All day" when the block covers the whole date. */
export function blockLabel(b: Block, date: string, tz: string) {
  const start = new Date(b.start_time);
  const end = new Date(b.end_time);
  const from = ymdIn(start, tz) < date ? null : clockIn(start, tz);
  const to = ymdIn(new Date(end.getTime() - 1), tz) > date ? null : clockIn(end, tz);
  return from || to ? `${from ?? '12:00 am'} – ${to ?? '12:00 am'}` : 'All day';
}

/** The add-booking sheet's client choices around the business's recent customers. */
export const WALK_IN = 'Walk-in';
export const NEW_CLIENT = 'New client';
export const ANYONE = 'Anyone';
export const NOW_SLOT = 'Now';

/* ---------- Event tickets tab ---------- */

/** Date badge for an event's business-local date ("12", "DEC"). */
export const eventBadge = (date: string | null) => {
  if (!date) return { day: '?', mon: 'TBC' };
  const d = isoDate(date);
  return { day: String(d.getDate()), mon: MON[d.getMonth()].toUpperCase() };
};

/** New dates offered when moving an event: the same weekday over the next few weeks. */
export const moveDates = (date: string | null, today: string, weeks = 4) =>
  Array.from({ length: weeks }, (_, i) => addDaysYmd(date && date > today ? date : today, 7 * (i + 1))).map((iso) => ({ iso, label: fmtIso(iso) }));

/** A guest's check-in state in the guest list. */
export const guestStatus = (g: Guest): { label: string; color: 'success' | 'inkFaint' | 'inkMuted' } =>
  g.status === 'in'
    ? { label: 'Checked in', color: 'success' }
    : g.status === 'partly_in'
      ? { label: `${g.checked_in} of ${g.quantity} in`, color: 'success' }
      : g.status === 'refunded'
        ? { label: g.kind === 'order' ? 'Refunded' : 'Cancelled', color: 'inkMuted' }
        : { label: 'Not yet', color: 'inkFaint' };

/** "18 / 24", or "18" when places are unlimited. */
export const soldText = (e: Pick<OrganiserEvent, 'sold' | 'capacity'>) => (e.capacity != null ? `${e.sold} / ${e.capacity}` : String(e.sold));

export const EVENT_MESSAGES = ['Doors open 30 minutes early', 'Parking is at the back', 'Bring your own clippers if you have them'] as const;

/* ---------- Scan ---------- */

export type ScanKind = 'ticket' | 'deal' | 'tused' | 'used' | 'other';
export type ScanResult = {
  title: string;
  /** Valid codes can be checked in / redeemed. */
  ok: boolean;
  rows: [string, string][];
  action?: string;
  doneStatus?: string;
  doneSub?: string;
  status?: string;
  statusSub?: string;
};

export const scanResults = (listed: boolean): Record<ScanKind, ScanResult> => ({
  ticket: {
    title: 'Event ticket',
    ok: true,
    rows: [
      ['Guest', 'Priya Sharma'],
      ['Ticket', 'GA × 2'],
      ['Event', 'Fade Masterclass for beginners'],
      ['Order', '#WHA-30981'],
    ],
    action: 'Check in 2 guests',
    doneStatus: 'Checked in',
    doneSub: '2 guests admitted just now',
  },
  deal: {
    title: 'Deal',
    ok: true,
    rows: listed
      ? [
          ['Customer', 'Alex M.'],
          ['Deal', '15% off a 60-min remedial massage'],
          ['Code', 'WHA-KRM15'],
          ['Ends', '20 Dec'],
        ]
      : [
          ['Customer', 'Alex M.'],
          ['Deal', '20% off your first cut'],
          ['Code', 'WHA-FADE20'],
          ['Ends', '31 Dec'],
        ],
    action: 'Redeem deal',
    doneStatus: 'Deal redeemed',
    doneSub: 'Apply the discount at the counter. It can’t be used again.',
  },
  tused: {
    title: 'Event ticket',
    ok: false,
    status: 'Already checked in',
    statusSub: 'Scanned today at 6:42 pm at the door',
    rows: [
      ['Guest', 'Daniel W.'],
      ['Ticket', 'GA × 1'],
      ['Event', 'Fade Masterclass for beginners'],
    ],
  },
  used: {
    title: 'Deal',
    ok: false,
    status: 'Already used',
    statusSub: 'Redeemed 28 Nov, 10:42 am by Marco Rossi',
    rows: [
      ['Customer', 'Liam T.'],
      ['Deal', '20% off your first cut'],
      ['Code', 'WHA-FADE20'],
    ],
  },
  other: {
    title: 'Not for this business',
    ok: false,
    status: 'Can’t redeem here',
    statusSub: 'This QR belongs to Sparkle & Shine Cleaning.',
    rows: [
      ['Deal', '20% off your first clean'],
      ['Code', 'WHA-SHINE20'],
    ],
  },
});

export const SCAN_DEMOS: Record<'tickets' | 'deals', { kind: ScanKind; label: string }[]> = {
  tickets: [
    { kind: 'ticket', label: 'Valid ticket' },
    { kind: 'tused', label: 'Already checked in' },
  ],
  deals: [
    { kind: 'deal', label: 'Valid deal' },
    { kind: 'used', label: 'Already used' },
    { kind: 'other', label: 'Another business' },
  ],
};

/** What a typed code resolves to in the demo. */
export const scanCode = (mode: 'tickets' | 'deals', raw: string, dealRedeemed: boolean): ScanKind => {
  const c = raw.trim().toUpperCase();
  if (mode === 'tickets') return /30981|^T-/.test(c) ? 'ticket' : 'tused';
  if (c === 'WHA-SHINE20') return 'other';
  if (dealRedeemed && /FADE20|KRM15/.test(c)) return 'used';
  return /^WHA-/.test(c) ? 'deal' : 'ticket';
};

/* ---------- Catalog ---------- */

export type PriceType = 'fixed' | 'from' | 'free';
export type CatalogService = {
  id: string;
  /** Category on the menu. */
  g: string;
  name: string;
  dur: number;
  price: number;
  team?: string[];
  ptype?: PriceType;
  /** Clean-up minutes after. */
  buf?: number;
  online?: boolean;
  deals?: boolean;
  desc?: string;
};

export const BIZ_TEAM = ['Marco Rossi', 'Jay Tran', 'Ali Khan'];

export const CATALOG_SERVICES: Record<'takes' | 'listed', CatalogService[]> = {
  takes: [
    { g: 'Haircuts', id: 'h1', name: 'Men’s haircut', dur: 30, price: 40, team: ['Marco Rossi', 'Jay Tran', 'Ali Khan'] },
    { g: 'Haircuts', id: 'h2', name: 'Skin fade', dur: 45, price: 50, team: ['Marco Rossi', 'Jay Tran'] },
    { g: 'Haircuts', id: 'h3', name: 'Kids cut', dur: 30, price: 30, team: ['Jay Tran'] },
    { g: 'Beard & shave', id: 'h4', name: 'Beard trim & line-up', dur: 20, price: 25, team: ['Ali Khan'] },
    { g: 'Beard & shave', id: 'h5', name: 'Hot towel shave', dur: 30, price: 35, team: ['Ali Khan'] },
    { g: 'Add-ons', id: 'h6', name: 'Hair wash & style', dur: 15, price: 15, team: ['Marco Rossi', 'Jay Tran', 'Ali Khan'] },
  ],
  listed: [
    { g: 'Remedial massage', id: 'm1', name: 'Remedial massage', dur: 30, price: 75 },
    { g: 'Remedial massage', id: 'm2', name: 'Remedial massage', dur: 60, price: 120 },
    { g: 'Relaxation', id: 'm3', name: 'Relaxation massage', dur: 60, price: 110 },
    { g: 'Relaxation', id: 'm4', name: 'Hot stone massage', dur: 90, price: 160 },
  ],
};

export type CatalogDeal = { id: string; big: string; small: string; title: string; code: string; ends: string; claimed: number; used: number };

export const CATALOG_DEALS: Record<'takes' | 'listed', CatalogDeal[]> = {
  takes: [
    { id: 'd1', big: '20%', small: 'off', title: '20% off your first cut', code: 'WHA-FADE20', ends: 'Ends 31 Dec', claimed: 86, used: 31 },
    { id: 'd2', big: 'A$10', small: 'off', title: 'A$10 off before 11 am', code: 'WHA-EARLY10', ends: 'Ongoing', claimed: 24, used: 9 },
    { id: 'd3', big: '5th', small: 'free', title: 'Your 5th cut is on us', code: 'WHA-LOYAL5', ends: 'Ongoing', claimed: 52, used: 4 },
  ],
  listed: [{ id: 'k1', big: '15%', small: 'off', title: '15% off a 60-min remedial massage', code: 'WHA-KRM15', ends: 'Ends 20 Dec', claimed: 41, used: 12 }],
};

export type CatalogEvent = { id: string; day: string; mon: string; title: string; meta: string; draft?: boolean };

export const CATALOG_EVENTS: CatalogEvent[] = [
  { id: 'ev1', day: '12', mon: 'DEC', title: 'Fade Masterclass for beginners', meta: 'Sat 12 Dec · 6:00 pm · 18 / 24 sold' },
  { id: 'ev2', day: '23', mon: 'JAN', title: 'Summer cut & BBQ day', meta: 'Sat 23 Jan · 11:00 am · Free registration', draft: true },
];

/** Colour bars that tell menu categories apart. */
export const CATEGORY_COLORS = [palette.sky300, palette.peach300, palette.green300, palette.violet200, palette.rose300, palette.teal200];

export const SERVICE_DURATIONS = [15, 30, 45, 60, 90, 120];
export const SERVICE_BUFFERS = [0, 5, 10, 15];
export const PRICE_TYPES: { key: PriceType; label: string }[] = [
  { key: 'fixed', label: 'Fixed' },
  { key: 'from', label: 'From' },
  { key: 'free', label: 'Free' },
];
export const BOOK_TYPES = ['One-to-one', 'Group class'] as const;
export const CLASS_SPOTS = ['4 spots', '6 spots', '8 spots', '10 spots', '12 spots'] as const;
export const SERVICE_WHERE = ['At my business', 'At the customer’s place', 'Either'] as const;
export const SERVICE_PAY = ['Pay in the app', 'In the app or at the venue', '20% deposit in the app'] as const;
export const SERVICE_ADDONS = ['Beard trim · +A$25', 'Hair wash & style · +A$15', 'Eyebrow tidy · +A$10', 'Hot towel · +A$10'];

/** 90 › "1 hr 30 min". */
export const fmtDur = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} hr${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`);

// ---- Menu, reviews and earnings (BizMore) ----

export const BIZ_RATING: Record<'takes' | 'listed', { rating: string; count: number }> = {
  takes: { rating: '4.6', count: 213 },
  listed: { rating: '4.8', count: 186 },
};

/** Share of reviews at each star level, 5 down to 1 (percent). */
export const RATING_BARS: { n: number; pct: number }[] = [
  { n: 5, pct: 72 },
  { n: 4, pct: 18 },
  { n: 3, pct: 6 },
  { n: 2, pct: 2 },
  { n: 1, pct: 2 },
];

export type BizReview = { id: string; n: number; who: string; svc: string; when: string; text: string; reply?: string };

export const BIZ_REVIEWS: Record<'takes' | 'listed', BizReview[]> = {
  takes: [
    { id: 'r1', n: 5, who: 'Liam T.', svc: 'Skin fade', when: 'Yesterday', text: 'Jay is a legend. Cleanest fade I’ve had in Canberra and he was right on time.' },
    { id: 'r2', n: 3, who: 'Chris D.', svc: 'Men’s haircut', when: '3 days ago', text: 'Good cut but I waited 15 minutes past my booking time.' },
    { id: 'r3', n: 5, who: 'Noah W.', svc: 'Beard trim', when: 'Last week', text: 'Ali knows beards. Will be back.', reply: 'Thanks Noah, see you next time!' },
  ],
  listed: [
    { id: 'r1', n: 5, who: 'Mei L.', svc: 'Remedial massage', when: '2 days ago', text: 'Best remedial massage in Kingston. Booked through their site after finding them on WHA.' },
    { id: 'r2', n: 4, who: 'Josh P.', svc: 'Relaxation massage', when: 'Last week', text: 'Lovely and calm. Parking was a bit hard to find.' },
  ],
};

/** Reviews still waiting for the business to reply. */
export const reviewsToReply = (mode: 'takes' | 'listed', replies: Record<string, string>) => BIZ_REVIEWS[mode].filter((r) => !(replies[r.id] || r.reply)).length;

export const PAYOUT = { amount: 'A$1,086.40', date: 'Mon 7 Dec', bank: 'Commonwealth Bank', last4: '4821' };

export const EARN_WEEK = { total: 'A$1,240 earned', today: 3 };
export const EARN_DAYS: { label: string; value: number }[] = [
  { label: 'Mon', value: 0 },
  { label: 'Tue', value: 140 },
  { label: 'Wed', value: 190 },
  { label: 'Thu', value: 260 },
  { label: 'Fri', value: 230 },
  { label: 'Sat', value: 320 },
  { label: 'Sun', value: 100 },
];

export type EarnTx = { title: string; sub: string; amt: string; tone: 'in' | 'out' | 'payout' };
export const EARN_TX: EarnTx[] = [
  { title: 'Skin fade · Liam T.', sub: 'Today, 9:30 am', amt: '+A$50.00', tone: 'in' },
  { title: 'WHA fee', sub: 'Today', amt: '−A$2.50', tone: 'out' },
  { title: 'Masterclass tickets × 3', sub: 'Yesterday', amt: '+A$135.00', tone: 'in' },
  { title: 'Refund · Chris D.', sub: 'Yesterday · cancelled', amt: '−A$40.00', tone: 'out' },
  { title: 'Payout to ···· 4821', sub: 'Mon 30 Nov', amt: 'A$968.20', tone: 'payout' },
];
export const EARN_NOTE = 'WHA fee is 5% per paid booking or ticket. Payouts go out every Monday for completed bookings and past events.';

// ---- Clients (BizClients) ----

export type ClientTag = 'New' | 'Regular' | 'Lapsed' | '';
export type BizClient = { name: string; phone: string; email: string; fav: string; visits: number; spent: string; last: string; since: string; tag: ClientTag; noShows: number };

export const BIZ_CLIENTS: BizClient[] = [
  { name: 'Liam T.', phone: '0412 555 019', email: 'liam.t@email.com', fav: 'Skin fade', visits: 18, spent: 'A$842', last: 'Today', since: 'Mar 2025', tag: 'Regular', noShows: 0 },
  { name: 'Alex M.', phone: '0400 123 456', email: 'alex.morgan@email.com', fav: 'Skin fade', visits: 3, spent: 'A$148', last: 'Today', since: 'Oct 2026', tag: 'New', noShows: 0 },
  { name: 'Sam K.', phone: '0433 220 781', email: 'sam.k@email.com', fav: 'Haircut + beard', visits: 11, spent: 'A$690', last: 'Today', since: 'Jun 2025', tag: 'Regular', noShows: 0 },
  { name: 'Ravi P.', phone: '0421 778 004', email: 'ravi.p@email.com', fav: 'Kids cut', visits: 6, spent: 'A$180', last: 'Today', since: 'Feb 2026', tag: '', noShows: 0 },
  { name: 'Chris D.', phone: '0451 902 336', email: 'chris.d@email.com', fav: 'Men’s haircut', visits: 4, spent: 'A$160', last: '2 days ago', since: 'Aug 2026', tag: '', noShows: 1 },
  { name: 'Noah W.', phone: '0402 615 870', email: 'noah.w@email.com', fav: 'Beard trim', visits: 9, spent: 'A$315', last: 'Last week', since: 'Nov 2025', tag: 'Regular', noShows: 0 },
  { name: 'Priya S.', phone: '0466 104 552', email: 'priya.s@email.com', fav: 'Masterclass', visits: 1, spent: 'A$45', last: 'Last week', since: 'Nov 2026', tag: 'New', noShows: 0 },
  { name: 'Daniel W.', phone: '0410 334 227', email: 'daniel.w@email.com', fav: 'Skin fade', visits: 7, spent: 'A$350', last: '6 weeks ago', since: 'Jan 2026', tag: '', noShows: 0 },
  { name: 'Marcus J.', phone: '0439 551 640', email: 'marcus.j@email.com', fav: 'Men’s haircut', visits: 5, spent: 'A$200', last: '3 months ago', since: 'Sep 2025', tag: 'Lapsed', noShows: 2 },
  { name: 'Ethan B.', phone: '0477 208 119', email: 'ethan.b@email.com', fav: 'Skin fade', visits: 2, spent: 'A$100', last: '4 months ago', since: 'Jul 2026', tag: 'Lapsed', noShows: 0 },
];

export const CLIENT_FILTERS: { label: string; tag?: ClientTag }[] = [{ label: 'All' }, { label: 'New', tag: 'New' }, { label: 'Regulars', tag: 'Regular' }, { label: 'Not seen in 60+ days', tag: 'Lapsed' }];

export const CLIENT_TAG: Record<Exclude<ClientTag, ''>, { label: string; bg: string; fg: string }> = {
  New: { label: 'New', bg: colors.surfaceIce, fg: colors.link },
  Regular: { label: 'Regular', bg: colors.successSoft, fg: colors.successStrong },
  Lapsed: { label: 'Not seen 60+ days', bg: colors.warningSoft, fg: colors.warningStrong },
};

/** Avatar backgrounds cycled down the client list. */
export const CLIENT_BGS = [palette.blue100, palette.amber100, palette.green50, palette.violet50, palette.amber50];

/** Last few visits for the client detail sheet. */
export const clientHistory = (c: BizClient) =>
  [
    { what: c.fav, when: c.last === 'Today' ? 'Today, 9:30 am' : c.last, status: c.last === 'Today' ? 'Upcoming' : 'Completed', amt: 'A$50' },
    { what: c.fav, when: '4 weeks earlier', status: 'Completed', amt: 'A$50' },
    { what: 'Beard trim', when: '2 months earlier', status: c.noShows ? 'No-show' : 'Completed', amt: 'A$25' },
  ].slice(0, Math.min(3, c.visits));

/** "Business · Takes bookings on WHA" and the like, for the account switcher. */
export function bizSub(b: Pick<BusinessSummary, 'status' | 'legacy' | 'booking_model'>) {
  if (b.status === 'in_review') return 'Business · In review';
  if (b.status === 'rejected') return 'Business · Changes needed';
  const mode = modeOf(b);
  return mode === 'new' ? 'Business · Setup in progress' : mode === 'listed' ? 'Business · List only' : 'Business · Takes bookings on WHA';
}
