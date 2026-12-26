import type { Href } from 'expo-router';
import type { ApiHours } from '@/api/services/businesses';
import type { BusinessDetail, BusinessPatch, PayoutSchedule, PayoutState } from '@/api/services/biz';
import type { LatLng } from '@/lib/leaflet';
import { type IconName } from '@/theme';
import { BIZ_CATEGORIES } from './biz';
import { DAY_NAMES } from './providers';
import { toHour } from './team';

/** Every page inside Business settings. */
export type SettingsView = 'hub' | 'details' | 'photos' | 'location' | 'hours' | 'model' | 'rules' | 'policy' | 'pause' | 'payouts' | 'notif';

export const SETTINGS_TITLES: Record<SettingsView, string> = {
  hub: 'Settings',
  details: 'Business details',
  photos: 'Photos & portfolio',
  location: 'Location',
  hours: 'Opening hours',
  model: 'How customers book',
  rules: 'Booking rules',
  policy: 'Cancellation policy',
  pause: 'Pause bookings',
  payouts: 'Payouts & tax',
  notif: 'Notifications',
};

export const isSettingsView = (v?: string): v is SettingsView => !!v && v in SETTINGS_TITLES;

/** The text fields of the details and location pages. */
export type BizDetails = {
  name: string;
  about: string;
  phone: string;
  email: string;
  web: string;
  ig: string;
  abn: string;
  addr: string;
  /** Where the address's map pin is. */
  pin: LatLng | null;
  park: string;
  base: string;
  link: string;
  cats: string[];
  mode: 'venue' | 'mobile';
};

export const detailsOf = (b: BusinessDetail): BizDetails => ({
  name: b.name,
  about: b.about,
  phone: b.phone ?? '',
  email: b.email ?? '',
  web: b.website ?? '',
  ig: b.instagram ?? '',
  abn: b.abn ?? '',
  addr: b.address ?? '',
  pin: b.latitude != null && b.longitude != null ? { lat: b.latitude, lng: b.longitude } : null,
  park: b.parking_note ?? '',
  base: b.base_city ?? b.city ?? '',
  link: b.booking_link ?? '',
  cats: b.categories,
  mode: b.mode,
});

/** Categories to pick from: the usual ones plus any the business already has ("Other" needs its own text, so it isn't offered here). */
export const categoryOptions = (mine: string[]) => [...new Set([...BIZ_CATEGORIES.filter((c) => c.label !== 'Other').map((c) => c.label), ...mine])];
export const MAX_CATEGORIES = 5;

/** Only the fields that changed (the server refuses an empty email, so untouched blanks are never sent). */
export function changedOnly(patch: BusinessPatch, before: BusinessPatch): BusinessPatch {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(patch)) {
    if (JSON.stringify(v) !== JSON.stringify(before[k as keyof BusinessPatch])) out[k] = v;
  }
  return out as BusinessPatch;
}

const t = (s: string) => s.trim();
export const detailsPatch = (d: BizDetails): BusinessPatch => ({
  name: t(d.name),
  about: t(d.about),
  phone: t(d.phone),
  email: t(d.email),
  website: t(d.web),
  instagram: t(d.ig),
  abn: d.abn.replace(/\s/g, ''),
  categories: d.cats,
});
const pinPatch = (d: BizDetails): BusinessPatch => (d.pin ? { latitude: d.pin.lat, longitude: d.pin.lng } : {});
export const locationPatch = (d: BizDetails): BusinessPatch => (d.mode === 'venue' ? { mode: d.mode, address: t(d.addr), ...pinPatch(d), parking_note: t(d.park) } : { mode: d.mode, base_city: t(d.base) });

/* ---------- Single choices ---------- */

type ChoiceValue = number | string | null;
type ChoiceDef = { label: string; hint?: string; options: readonly (readonly [string, ChoiceValue])[]; fmt: (v: ChoiceValue) => string };

const mins = (v: ChoiceValue) => {
  const m = Number(v);
  if (!m) return 'No minimum';
  if (m % 1440 === 0) return m === 1440 ? '1 day' : `${m / 1440} days`;
  if (m % 60 === 0) return m === 60 ? '1 hour' : `${m / 60} hours`;
  return `${m} min`;
};
const percent = (v: ChoiceValue) => (v === 0 ? 'No fee' : v === 100 ? 'Full price' : `${v}%`);
const FEE_KIND = { free: 'Free', flat: 'flat', per_km: 'per km' } as const;
const fee = (v: ChoiceValue) => {
  const [kind, amount] = String(v).split(':') as [keyof typeof FEE_KIND, string];
  return kind === 'free' ? 'Free' : `A$${amount} ${FEE_KIND[kind] ?? ''}`.trim();
};

/** Single-choice settings: chips, the value each one saves, and how another saved value reads. */
export const SETTING_CHOICES = {
  lead: { label: 'Minimum notice', hint: 'How soon before a slot people can book', options: [['No minimum', 0], ['1 hour', 60], ['2 hours', 120], ['1 day', 1440]], fmt: mins },
  ahead: { label: 'Book up to', hint: 'How far ahead the calendar opens', options: [['2 weeks', 14], ['1 month', 30], ['2 months', 60], ['6 months', 180]], fmt: (v) => (v === null ? 'No limit' : `${v} days`) },
  slot: { label: 'Time slots every', options: [['15 min', 15], ['30 min', 30], ['1 hour', 60]], fmt: (v) => `${v} min` },
  cx: { label: 'Free cancellation up to', hint: 'After this, the fee below applies', options: [['2 hours', 2], ['12 hours', 12], ['24 hours', 24], ['48 hours', 48]], fmt: (v) => (v === 0 ? 'Any time' : `${v} hours`) },
  cxfee: { label: 'Late cancellation fee', options: [['No fee', 0], ['25%', 25], ['50%', 50], ['Full price', 100]], fmt: percent },
  ns: { label: 'No-show fee', options: [['No fee', 0], ['50%', 50], ['Full price', 100]], fmt: percent },
  pay: { label: 'Payout schedule', options: [['Daily', 'daily'], ['Weekly', 'weekly'], ['Monthly', 'monthly']], fmt: (v) => String(v) },
  travel: { label: 'How far you travel', options: [['10 km', 10], ['20 km', 20], ['30 km', 30], ['Whole city', null]], fmt: (v) => (v === null ? 'Whole city' : `${v} km`) },
  fee: { label: 'Travel fee', options: [['Free', 'free:0'], ['A$10 flat', 'flat:10'], ['A$1 per km', 'per_km:1']], fmt: fee },
} satisfies Record<string, ChoiceDef>;
export type ChoiceKey = keyof typeof SETTING_CHOICES;
export type Choices = Record<ChoiceKey, ChoiceValue>;

const def = (k: ChoiceKey): ChoiceDef => SETTING_CHOICES[k];
/** The chip for a value: its own label, or the saved value spelled out when it isn't one of the chips. */
export const choiceLabel = (k: ChoiceKey, v: ChoiceValue) => def(k).options.find((o) => o[1] === v)?.[0] ?? def(k).fmt(v);
/** The chips, with the saved value first when it isn't one of them (set on the website). */
export const choiceOptions = (k: ChoiceKey, v: ChoiceValue) => {
  const labels = def(k).options.map((o) => o[0]);
  return def(k).options.some((o) => o[1] === v) ? labels : [choiceLabel(k, v), ...labels];
};
export const choiceValue = (k: ChoiceKey, label: string, current: ChoiceValue) => def(k).options.find((o) => o[0] === label)?.[1] ?? current;

export function choicesOf(b: BusinessDetail): Choices {
  const r = b.booking_rules;
  const c = b.cancellation_policy;
  const f = b.service_area?.travel_fee;
  return {
    lead: r?.min_notice_minutes ?? 120,
    ahead: r ? r.book_ahead_days : 60,
    slot: r?.slot_interval_minutes ?? 15,
    cx: c?.free_until_hours ?? 24,
    cxfee: c?.late_fee_percent ?? 50,
    ns: c?.no_show_fee_percent ?? 100,
    pay: b.payouts?.schedule ?? 'weekly',
    travel: b.service_area ? b.service_area.travel_radius_km : 20,
    fee: f ? `${f.kind}:${f.amount}` : 'free:0',
  };
}

const n = (v: ChoiceValue) => Number(v);
export const rulesPatch = (c: Choices, sw: Switches): BusinessPatch => ({
  booking_rules: { min_notice_minutes: n(c.lead), book_ahead_days: c.ahead === null ? null : n(c.ahead), slot_interval_minutes: n(c.slot), auto_confirm: sw.auto_confirm, customers_pick_member: sw.customers_pick_member, walk_ins_welcome: sw.walk_ins_welcome },
});
export const policyPatch = (c: Choices, text: string): BusinessPatch => ({ cancellation_policy: { free_until_hours: n(c.cx), late_fee_percent: n(c.cxfee), no_show_fee_percent: n(c.ns), text: text.trim() } });
export function travelPatch(c: Choices): BusinessPatch {
  const [kind, amount] = String(c.fee).split(':') as ['free' | 'flat' | 'per_km', string];
  return { service_area: { travel_radius_km: c.travel === null ? null : n(c.travel), travel_fee: { kind, amount: Number(amount) || 0 } } };
}

/** What customers read when the business hasn't written its own policy. */
export function policyText(c: Choices) {
  const late = choiceLabel('cxfee', c.cxfee);
  const ns = choiceLabel('ns', c.ns);
  return `Free cancellation up to ${choiceLabel('cx', c.cx)} before your appointment. Later cancellations are charged ${late}${c.cxfee === 0 || c.cxfee === 100 ? '' : ' of the price'}. No-shows are charged ${ns.toLowerCase()}.`;
}

/** Everything the settings pages save, as the business has it now: compare with it to send only what changed. */
export function savedPatch(b: BusinessDetail): BusinessPatch {
  const d = detailsOf(b);
  const c = choicesOf(b);
  const s = switchesOf(b);
  return {
    ...detailsPatch(d),
    mode: d.mode,
    address: t(d.addr),
    ...pinPatch(d),
    parking_note: t(d.park),
    base_city: t(d.base),
    booking_model: b.booking_model,
    booking_link: t(d.link),
    ...rulesPatch(c, s),
    ...policyPatch(c, b.cancellation_policy?.text || policyText(c)),
    ...travelPatch(c),
    gst_registered: s.gst_registered,
    payout_schedule: c.pay as PayoutSchedule,
  };
}

/* ---------- On/off settings ---------- */

export type Switches = { auto_confirm: boolean; customers_pick_member: boolean; walk_ins_welcome: boolean; gst_registered: boolean };
export type SwitchKey = keyof Switches;
export type SettingSwitch = { key: SwitchKey; label: string; sub: string };

export const switchesOf = (b: BusinessDetail): Switches => ({
  auto_confirm: b.booking_rules?.auto_confirm ?? true,
  customers_pick_member: b.booking_rules?.customers_pick_member ?? true,
  walk_ins_welcome: b.booking_rules?.walk_ins_welcome ?? false,
  gst_registered: b.gst_registered,
});

export const RULE_SWITCHES: SettingSwitch[] = [
  { key: 'auto_confirm', label: 'Confirm bookings automatically', sub: 'Turn off to approve each booking yourself' },
  { key: 'customers_pick_member', label: 'Let customers choose a team member', sub: 'Otherwise we assign whoever is free' },
  { key: 'walk_ins_welcome', label: 'Show “Walk-ins welcome”', sub: 'Adds a note to your page' },
];
export const TAX_SWITCHES: SettingSwitch[] = [{ key: 'gst_registered', label: 'Registered for GST', sub: 'Adds GST to invoices and reports' }];

/* ---------- Opening hours ---------- */

/** Opening hours per weekday (Monday first): null when closed, otherwise [open, close] in decimal hours. */
export type DayHours = [number, number] | null;
export type WeekHours = { allDay: boolean; days: DayHours[] };

export const WEEKDAYS = DAY_NAMES;
export const OPEN_RANGE_HOURS = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];
/** A new open day, and every day until hours are first saved (the server books 9 to 5 then). */
export const DEFAULT_DAY: [number, number] = [9, 17];

/** 9 → "9:00 am", 13.5 → "1:30 pm". */
export const fmtClock = (h: number) => `${Math.floor(h) % 12 || 12}${h % 1 ? ':30' : ':00'}${h % 24 < 12 ? ' am' : ' pm'}`;
/** 9.5 → "09:30 AM", as the server stores it. */
const amPm = (h: number) => `${String(Math.floor(h) % 12 || 12).padStart(2, '0')}:${h % 1 ? '30' : '00'} ${h % 24 < 12 ? 'AM' : 'PM'}`;
/** To the nearest half hour, as the chips offer. */
const half = (h: number) => Math.round(h * 2) / 2;

export function hoursOf(h: ApiHours | null): WeekHours {
  if (!h) return { allDay: false, days: WEEKDAYS.map(() => DEFAULT_DAY) };
  return {
    allDay: h.is24_7,
    days: WEEKDAYS.map((day) => {
      const s = h.schedule.find((x) => x.day.toLowerCase() === day.toLowerCase());
      const a = s?.isOpen ? toHour(s.openTime) : null;
      const close = s?.isOpen ? toHour(s.closeTime) : null;
      // Closing at midnight ("12:00 AM") ends the day, it doesn't close it.
      const b = close === 0 ? 24 : close;
      return a != null && b != null && b > a ? [half(a), half(b)] : null;
    }),
  };
}

export const hoursBody = (w: WeekHours): ApiHours => ({
  is24_7: w.allDay,
  schedule: WEEKDAYS.map((day, i) => {
    const r = w.days[i];
    return { day, isOpen: !!r, openTime: amPm(r?.[0] ?? DEFAULT_DAY[0]), closeTime: amPm(r?.[1] ?? DEFAULT_DAY[1]) };
  }),
});

export const hoursSummary = (w: WeekHours) => (w.allDay ? 'Open 24 hours, every day' : `${w.days.filter(Boolean).length} days open`);

/* ---------- Photos ---------- */

export const PHOTO_KINDS = [
  { kind: 'photos', title: 'Photos', max: 10, note: 'The first photo is your cover. Tap a photo to set it as the cover or remove it. Great photos get up to 3× more views.' },
  { kind: 'portfolio', title: 'Portfolio', max: 20, note: 'Show your best work. Customers see these on your page.' },
] as const;
export type PhotoKind = (typeof PHOTO_KINDS)[number]['kind'];

/* ---------- Booking model, location, payouts ---------- */

export const LOCATION_MODES = [
  { key: 'venue', label: 'At my location' },
  { key: 'mobile', label: 'I go to customers' },
] as const;

export const BOOKING_MODELS = [
  { key: 'book', title: 'Take bookings in WHA', sub: 'Customers book and pay in the app. Online calendar, deals, tickets and weekly payouts.', price: 'Free to join · small fee per paid booking' },
  { key: 'listed', title: 'List only', sub: 'Your page shows in WHA with Call and “Book on their website”. Keep your own booking system.', price: 'Free listing' },
] as const;

/** "Commonwealth Bank ···· 4821", or what's missing. */
export function payoutBank(p: PayoutState | undefined) {
  if (!p?.bank) return { bank: p?.connected ? 'Bank account not added yet' : 'Payouts aren’t set up', short: 'Not set up' };
  const name = p.bank.bank_name ?? 'Bank account';
  return { bank: `${name} ···· ${p.bank.last4}`, short: `···· ${p.bank.last4}` };
}
export const scheduleLabel = (s: PayoutSchedule) => choiceLabel('pay', s);

/* ---------- Notifications ---------- */

/** What a business is told about (pushed to the team; staff get the first group). The server doesn't let a business turn these off. */
export const BIZ_NOTICES: { label: string; sub: string; icon: IconName }[] = [
  { label: 'New bookings and requests', sub: 'Everyone on the team', icon: 'calendar' },
  { label: 'Cancellations and changes', sub: 'Everyone on the team', icon: 'reschedule' },
  { label: 'New reviews', sub: 'Everyone on the team', icon: 'star' },
  { label: 'Deals redeemed and tickets sold', sub: 'Everyone on the team', icon: 'ticket' },
  { label: 'Payouts and weekly page stats', sub: 'Owners and admins', icon: 'cash' },
];
export const BIZ_NOTICES_NOTE = 'Business notices go to your team’s phones and the business inbox. To silence them, turn off notifications for WHA in your phone’s settings.';

/** Hub rows that leave settings for another screen. */
export const SETTINGS_LINKS: Record<'team' | 'help' | 'personal', { label: string; sub: string; icon: IconName; href: Href }> = {
  team: { label: 'Team & permissions', sub: 'Roles, roster and time off', icon: 'users', href: '/biz/team' },
  help: { label: 'Help & support', sub: 'Chat with the WHA business team', icon: 'help', href: '/help' },
  personal: { label: 'Your own notifications', sub: 'Bookings, reminders and offers for you', icon: 'bell', href: '/notification-settings' },
};

export const CLOSE_BIZ_TEXT =
  'Your page comes off WHA and nobody can book. Upcoming bookings and events are cancelled and refunded. Your personal account isn’t affected. To take a short break instead, use Pause bookings.';
