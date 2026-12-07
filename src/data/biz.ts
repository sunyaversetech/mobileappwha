import type { Href } from 'expo-router';
import type { ImageKey } from '@/assets/images';
import type { BizPause, PauseKind } from '@/store/AppStore';
import { colors, type IconName } from '@/theme';

/** Which business dashboard is showing: takes bookings, list only, or a new unverified business. */
export type BizMode = 'takes' | 'listed' | 'new';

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

export type BizBookingStatus = 'in' | 'next' | 'ok' | 'cancel' | 'noshow' | 'moved' | 'bcancel';

export type BizBooking = {
  id: string;
  /** Days from today (0–6). */
  d: number;
  time: string;
  len: string;
  who: string;
  what: string;
  pro: string;
  price: string;
  st: BizBookingStatus;
  note?: string;
  /** Pays at the venue (take payment after check-in). */
  venue?: boolean;
};

export const BIZ_BOOKINGS: BizBooking[] = [
  { id: 'b1', d: 0, time: '9:30 am', len: '45 min', who: 'Liam T.', what: 'Skin fade', pro: 'Jay Tran', price: 'A$50', st: 'in' },
  { id: 'b2', d: 0, time: '10:15 am', len: '45 min', who: 'Alex M.', what: 'Skin fade', pro: 'Marco Rossi', price: 'A$53.90', st: 'next', note: 'Paid in app · promo WHA-FADE20' },
  { id: 'b3', d: 0, time: '11:00 am', len: '50 min', who: 'Sam K.', what: 'Men’s haircut + Beard trim', pro: 'Ali Khan', price: 'A$65', st: 'ok', note: 'Pays at the venue', venue: true },
  { id: 'b4', d: 0, time: '1:30 pm', len: '30 min', who: 'Ravi P.', what: 'Kids cut', pro: 'Jay Tran', price: 'A$30', st: 'ok' },
  { id: 'b5', d: 0, time: '3:00 pm', len: '30 min', who: 'Chris D.', what: 'Men’s haircut', pro: 'Marco Rossi', price: 'A$40', st: 'cancel' },
  { id: 'b6', d: 1, time: '9:00 am', len: '45 min', who: 'Noah W.', what: 'Skin fade', pro: 'Jay Tran', price: 'A$50', st: 'ok' },
  { id: 'b7', d: 1, time: '12:00 pm', len: '20 min', who: 'Ethan B.', what: 'Beard trim & line-up', pro: 'Ali Khan', price: 'A$25', st: 'ok' },
  { id: 'b8', d: 2, time: '8:30 am', len: '45 min', who: 'Oliver S.', what: 'Skin fade', pro: 'Marco Rossi', price: 'A$50', st: 'ok' },
];

/** Status pill per booking state. */
export const BOOKING_TAG: Record<BizBookingStatus, { label: string; bg: string; fg: string }> = {
  in: { label: 'Checked in', bg: colors.successSoft, fg: colors.successStrong },
  next: { label: 'Next', bg: colors.surfaceSelected, fg: colors.ink },
  ok: { label: 'Confirmed', bg: colors.surfaceMuted, fg: colors.inkSoft },
  cancel: { label: 'Cancelled', bg: colors.surfaceMuted, fg: colors.inkFaint },
  noshow: { label: 'No-show', bg: colors.surfaceMuted, fg: colors.inkFaint },
  moved: { label: 'Time change sent', bg: colors.surfaceSelected, fg: colors.ink },
  bcancel: { label: 'Cancelled by you', bg: colors.surfaceMuted, fg: colors.inkFaint },
};

/* ---------- Pause bookings ---------- */

export const PAUSE_OPTIONS: { key: PauseKind; label: string; short: string; sub: string }[] = [
  { key: 'today', label: 'For the rest of today', short: 'Rest of today', sub: 'Back on tomorrow morning' },
  { key: 'tomorrow', label: 'Today and tomorrow', short: 'Today and tomorrow', sub: 'Back on Tue 8 Dec' },
  { key: 'custom', label: 'Custom days', short: 'Custom days', sub: 'Pick the dates' },
  { key: 'indef', label: 'Until I turn it back on', short: 'Until I resume', sub: 'You resume when you’re ready' },
];

/** Business-side "today" (Mon 7 Dec) and the default custom pause range. */
export const BIZ_TODAY = new Date(2026, 11, 7);
export const PAUSE_DEFAULT: BizPause = { kind: 'today', from: '2026-12-07', to: '2026-12-09' };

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

/** How long bookings are paused for, in words. */
export const pauseText = (p: BizPause) =>
  ({ today: 'Until the end of today', tomorrow: 'Until the end of Mon 7 Dec', indef: 'Until you turn bookings back on', custom: `${fmtIso(p.from)} – ${fmtIso(p.to)}` })[p.kind];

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
