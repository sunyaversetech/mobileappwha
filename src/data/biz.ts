import type { Href } from 'expo-router';
import type { BusinessSummary } from '@/api/services/auth';
import type { BusinessDetail, Earnings, Pause, Report, Scan } from '@/api/services/biz';
import type { BizBooking, BizTag, Block } from '@/api/services/bizBookings';
import type { Client, ClientBooking, ClientBookingStatus } from '@/api/services/bizClients';
import type { Guest, OrganiserEvent } from '@/api/services/bizEvents';
import type { ReviewView } from '@/data/business';
import { aud } from '@/lib/booking';
import { timeAgo } from '@/lib/time';
import { addDaysYmd, atZone, clockIn, ymdIn } from '@/lib/zone';
import type { BizPause, PauseKind } from '@/store/AppStore';
import { colors, palette, type ColorToken, type IconName } from '@/theme';

/** Which business dashboard is showing: takes bookings, list only, or a new unverified business. */
export type BizMode = 'takes' | 'listed' | 'new';

/** A business's dashboard: `new` until it's live (legacy businesses always were), then by booking model. */
export const modeOf = (b: Pick<BusinessSummary, 'status' | 'legacy' | 'booking_model'> | null): BizMode =>
  !b ? 'takes' : b.status !== 'live' && !b.legacy ? 'new' : b.booking_model === 'listed' ? 'listed' : 'takes';

type Kpi = Report['kpis'][number];

export type BizStat = { icon: IconName; label: string; value: string; trend: string; up: boolean; href: Href };

/** Icon and destination for each Overview figure the server sends. */
const STAT_LINKS: Record<string, { icon: IconName; href: Href }> = {
  Sales: { icon: 'cash', href: '/biz/earnings' },
  Bookings: { icon: 'calendar', href: '/bookings' },
  'New clients': { icon: 'smile', href: '/biz/clients' },
  'Avg rating': { icon: 'star', href: '/biz/reviews' },
  'Page views': { icon: 'eye', href: { pathname: '/biz/reports', params: { tab: 'Page' } } },
  'Website taps': { icon: 'external', href: { pathname: '/biz/reports', params: { tab: 'Page' } } },
  Calls: { icon: 'phone', href: { pathname: '/biz/reports', params: { tab: 'Page' } } },
  'Deals redeemed': { icon: 'tag', href: { pathname: '/catalog', params: { tab: 'Deals' } } },
};

/** Home's stat cards from the last 7 days' Overview figures. */
export const homeStats = (kpis: Kpi[]): BizStat[] =>
  kpis.map((k) => ({
    ...(STAT_LINKS[k.label] ?? { icon: 'chart' as IconName, href: '/biz/reports' as Href }),
    label: k.label,
    value: k.text,
    up: (k.delta_pct ?? 0) > 0,
    trend: k.delta_pct == null ? '' : k.delta_pct === 0 ? 'Same as the week before' : `${k.delta_pct > 0 ? '+' : '−'}${Math.abs(k.delta_pct)}% vs the week before`,
  }));

/** "7 Dec – 13 Dec" for a report's period, read in its zone. */
export const periodText = (r: Pick<Report, 'from' | 'to' | 'timezone'>) =>
  `${fmtIso(ymdIn(new Date(r.from), r.timezone))} – ${fmtIso(ymdIn(new Date(new Date(r.to).getTime() - 1), r.timezone))}`;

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
export type PageTask = { label: string; done: boolean; href: Href };

/** What's left to make the page complete, from the business's details and its live page. */
export function pageTasks(
  mode: Exclude<BizMode, 'new'>,
  b: Pick<BusinessDetail, 'about' | 'phone' | 'website' | 'photos' | 'portfolio' | 'payouts'> | undefined,
  page: { services: number; team: number; hours: string[]; deals: number } | undefined,
): PageTask[] {
  const details: Href = { pathname: '/biz/settings', params: { view: 'details' } };
  const photos: Href = { pathname: '/biz/settings', params: { view: 'photos' } };
  const hasHours = !!page?.hours.some((h) => h !== 'Closed');
  return mode === 'takes'
    ? [
        { label: 'Business details', done: !!b?.about.trim(), href: details },
        { label: 'Services and prices', done: !!page?.services, href: '/catalog' },
        { label: 'Team and hours', done: !!page?.team && hasHours, href: '/biz/team' },
        { label: 'Payouts', done: !!b?.payouts?.payouts_enabled, href: '/biz/earnings' },
        { label: 'Portfolio photos', done: !!b?.portfolio.length, href: photos },
      ]
    : [
        { label: 'Business details', done: !!b?.about.trim(), href: details },
        { label: 'Website and phone', done: !!(b?.website && b.phone), href: details },
        { label: 'Photos and portfolio', done: !!(b?.photos.length && b.portfolio.length), href: photos },
        { label: 'Opening hours', done: hasHours, href: { pathname: '/biz/settings', params: { view: 'hours' } } },
        { label: 'First deal', done: !!page?.deals, href: '/biz/deal-edit' },
      ];
}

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

/**
 * The pause as the business API takes it: custom days as whole days where the business is,
 * from the first day's midnight to the midnight after the last (the server works out today and tomorrow).
 */
export const pausePatch = (p: BizPause, tz: string) =>
  p.kind === 'custom' ? { kind: p.kind, from: atZone(p.from, 0, 0, tz).toISOString(), to: atZone(addDaysYmd(p.to, 1), 0, 0, tz).toISOString() } : { kind: p.kind };

/** A pause that still holds: one that has ended stays saved until the business resumes, but customers can book again. */
export const pauseActive = (p: Pause | null | undefined, now = new Date()): p is Pause => !!p && (!p.to || new Date(p.to) > now);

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

/** How long bookings are paused for, in words (the days as the business counts them; the end is the midnight after the last day). */
export const pauseText = (p: Pause, tz: string) =>
  ({
    today: 'Until the end of today',
    tomorrow: 'Until the end of tomorrow',
    indef: 'Until you turn bookings back on',
    custom: `${fmtIso(ymdIn(new Date(p.from), tz))} – ${fmtIso(ymdIn(new Date(new Date(p.to ?? p.from).getTime() - 1), tz))}`,
  })[p.kind];

/* ---------- Setup ---------- */

export const SETUP_ITEMS: { key: 'basic' | 'contact' | 'photos' | 'payout' | 'id'; title: string; hint: string; icon: IconName; optional?: boolean }[] = [
  { key: 'basic', title: 'Business info', hint: '', icon: 'home' },
  { key: 'contact', title: 'Contact details & ABN', hint: 'Phone, email and ABN', icon: 'phone' },
  { key: 'photos', title: 'Photos & description', hint: 'At least 3 photos and a short intro', icon: 'camera' },
  { key: 'payout', title: 'Payouts', hint: 'Only needed to take paid bookings', icon: 'cash', optional: true },
  { key: 'id', title: 'Owner ID', hint: 'Driver licence or passport', icon: 'idCard', optional: true },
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

/** The Catalog's line and tag for an event. */
export function eventListing(e: OrganiserEvent) {
  const free = e.ticketing === 'registration' || e.ticketing === 'free';
  const meta = e.ticketing === 'external' ? `${e.when} · Tickets on your website` : `${e.when} · ${soldText(e)} ${free ? 'registered' : 'sold'}`;
  const tag = e.sales_paused
    ? { label: 'Sales paused', bg: colors.warningSoft }
    : e.ticketing === 'presale'
      ? { label: 'Presale', bg: colors.surfaceSelected }
      : { label: free ? 'Registration open' : 'On sale', bg: colors.successSoft };
  return { meta, tag, editable: e.ticketing !== 'external', pausable: e.ticketing !== 'external' };
}

export const EVENT_MESSAGES = ['Doors open 30 minutes early', 'Parking is at the back', 'Bring your own clippers if you have them'] as const;

/* ---------- Scan ---------- */

/** The result sheet's status line for a scanned code. */
export function scanStatus(r: Scan, done: { status: string; sub: string } | null) {
  if (r.ok) {
    return done
      ? { status: done.status, sub: done.sub, ok: true, done: true }
      : { status: 'Valid', sub: r.kind === 'deal' ? 'Deal is active and belongs to your business' : 'Ticket is genuine and not yet used', ok: true, done: false };
  }
  return { status: r.status ?? '', sub: r.status_sub ?? '', ok: false, done: false };
}

/** A camera reading the same code again within this window is ignored. */
export const SCAN_REPEAT_MS = 3000;

/* ---------- Catalog ---------- */

export type PriceType = 'fixed' | 'from' | 'free';
/** Colour bars that tell menu categories apart. */
export const CATEGORY_COLORS = [palette.sky300, palette.peach300, palette.green300, palette.violet200, palette.rose300, palette.teal200];

export const SERVICE_DURATIONS = [15, 30, 45, 60, 90, 120];
export const SERVICE_BUFFERS = [0, 5, 10, 15];
export const PRICE_TYPES: { key: PriceType; label: string }[] = [
  { key: 'fixed', label: 'Fixed' },
  { key: 'from', label: 'From' },
  { key: 'free', label: 'Free' },
];

/** 90 › "1 hr 30 min". */
export const fmtDur = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} hr${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`);

// ---- Menu, reviews and earnings (BizMore) ----

/** Average, count and the share at each star level (5 down to 1, as 0–1). */
export function ratingSummary(list: Pick<ReviewView, 'rating'>[]) {
  const count = list.length;
  const avg = count ? list.reduce((n, r) => n + r.rating, 0) / count : 0;
  return {
    rating: count ? avg.toFixed(1) : '–',
    count,
    bars: [5, 4, 3, 2, 1].map((n) => ({ n, pct: count ? list.filter((r) => Math.round(r.rating) === n).length / count : 0 })),
  };
}

/** Reviews still waiting for the business to reply. */
export const needsReply = (list: Pick<ReviewView, 'reply'>[]) => list.filter((r) => !r.reply).length;

/** "Liam T. · 2 days ago · Verified booking" (reviews need a completed booking). */
export const reviewByline = (r: Pick<ReviewView, 'name' | 'date'>) => `${r.name} · ${timeAgo(r.date)} · Verified booking`;

/* ---------- Earnings ---------- */

export type EarnTx = Earnings['transactions'][number];

/** "+A$50.00" in, "−A$2.50" out, "A$968.20" paid out. */
export const txAmount = (t: Pick<EarnTx, 'amount' | 'tone'>) => {
  const v = aud(Math.abs(t.amount));
  return t.tone === 'in' ? `+${v}` : t.tone === 'out' ? `−${v}` : v;
};

/** "Mon 7 Dec · to Commonwealth Bank ···· 4821" (the bank once payouts are set up). */
export const payoutLine = (date: string, bank: { bank_name: string | null; last4: string } | null | undefined) =>
  [fmtIso(date), bank ? `to ${[bank.bank_name, `···· ${bank.last4}`].filter(Boolean).join(' ')}` : null].filter(Boolean).join(' · ');

// ---- Clients (BizClients) ----

export type ClientTag = 'New' | 'Regular' | 'Lapsed' | '';

const DAY_MS = 86_400_000;
const daysSince = (iso: string, now: Date) => Math.floor((now.getTime() - new Date(iso).getTime()) / DAY_MS);

/** Not seen in 60+ days, first booked in the last 30, or 3+ bookings. */
export function clientTag(c: Pick<Client, 'bookings_count' | 'first_booking_at' | 'last_booking_at'>, now = new Date()): ClientTag {
  if (daysSince(c.last_booking_at, now) > 60) return 'Lapsed';
  if (daysSince(c.first_booking_at, now) <= 30) return 'New';
  return c.bookings_count >= 3 ? 'Regular' : '';
}

export const CLIENT_FILTERS: { label: string; tag?: ClientTag }[] = [{ label: 'All' }, { label: 'New', tag: 'New' }, { label: 'Regulars', tag: 'Regular' }, { label: 'Not seen in 60+ days', tag: 'Lapsed' }];

export const CLIENT_TAG: Record<Exclude<ClientTag, ''>, { label: string; bg: string; fg: string }> = {
  New: { label: 'New', bg: colors.surfaceIce, fg: colors.link },
  Regular: { label: 'Regular', bg: colors.successSoft, fg: colors.successStrong },
  Lapsed: { label: 'Not seen 60+ days', bg: colors.warningSoft, fg: colors.warningStrong },
};

/** Avatar backgrounds cycled down the client list. */
export const CLIENT_BGS = [palette.blue100, palette.amber100, palette.green50, palette.violet50, palette.amber50];

const shortDate = (iso: string, tz: string) => new Date(iso).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', timeZone: tz });

/** "3 bookings · last 2 weeks ago", or "· next Mon 21 Dec" when their latest booking is still to come. */
export function clientLine(c: Pick<Client, 'bookings_count' | 'last_booking_at'>, tz: string, now = new Date()) {
  const visits = `${c.bookings_count} ${c.bookings_count === 1 ? 'booking' : 'bookings'}`;
  const d = daysSince(c.last_booking_at, now);
  if (new Date(c.last_booking_at) > now) return `${visits} · next ${shortDate(c.last_booking_at, tz)}`;
  const ago = d < 1 ? 'today' : d === 1 ? 'yesterday' : d < 14 ? `${d} days ago` : d < 60 ? `${Math.round(d / 7)} weeks ago` : `${Math.round(d / 30)} months ago`;
  return `${visits} · last ${ago}`;
}

/** "Mar 2025" */
export const clientSince = (iso: string) => new Date(iso).toLocaleDateString('en-AU', { month: 'short', year: 'numeric' });

/** The service they book most, not counting cancellations. */
export function favouriteService(list: ClientBooking[]) {
  const counts = new Map<string, number>();
  for (const b of list) if (b.service_id?.name && b.status !== 'cancelled' && b.status !== 'refunded') counts.set(b.service_id.name, (counts.get(b.service_id.name) ?? 0) + 1);
  return [...counts].sort((x, y) => y[1] - x[1])[0]?.[0] ?? '—';
}

export const noShows = (list: ClientBooking[]) => list.filter((b) => b.status === 'no_show').length;

const HISTORY_STATUS: Record<ClientBookingStatus, { label: string; ink: ColorToken }> = {
  pending: { label: 'Requested', ink: 'link' },
  confirmed: { label: 'Upcoming', ink: 'link' },
  rescheduled: { label: 'Upcoming', ink: 'link' },
  arrived: { label: 'Checked in', ink: 'successStrong' },
  completed: { label: 'Completed', ink: 'successStrong' },
  no_show: { label: 'No-show', ink: 'warningStrong' },
  cancelled: { label: 'Cancelled', ink: 'inkMuted' },
  refunded: { label: 'Refunded', ink: 'inkMuted' },
};

/** Their latest bookings for the detail sheet: "Skin fade", "Mon 7 Dec, 9:30 am", status and price. */
export const clientHistory = (list: ClientBooking[], tz: string, max = 5) =>
  list.slice(0, max).map((b) => {
    const st = HISTORY_STATUS[b.status] ?? { label: b.status, ink: 'inkMuted' as const };
    const past = new Date(b.start_time) < new Date();
    return {
      id: b._id,
      what: b.service_id?.name ?? 'Appointment',
      when: `${shortDate(b.start_time, tz)}, ${clockIn(b.start_time, tz)}`,
      status: past && (b.status === 'confirmed' || b.status === 'rescheduled') ? 'Confirmed' : st.label,
      ink: st.ink,
      amt: aud(b.total_price ?? 0),
    };
  });

/** "Business · Takes bookings on WHA" and the like, for the account switcher. */
export function bizSub(b: Pick<BusinessSummary, 'status' | 'legacy' | 'booking_model'>) {
  if (b.status === 'in_review') return 'Business · In review';
  if (b.status === 'rejected') return 'Business · Changes needed';
  const mode = modeOf(b);
  return mode === 'new' ? 'Business · Setup in progress' : mode === 'listed' ? 'Business · List only' : 'Business · Takes bookings on WHA';
}
