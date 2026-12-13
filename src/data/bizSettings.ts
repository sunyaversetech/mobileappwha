import type { Href } from 'expo-router';
import { palette, tiles, type IconName } from '@/theme';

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

export type BizDetails = {
  name: string;
  about: string;
  phone: string;
  email: string;
  web: string;
  ig: string;
  abn: string;
  addr: string;
  park: string;
  base: string;
  cats: string[];
  mode: 'venue' | 'mobile';
};

export const BIZ_DETAILS: Record<'takes' | 'listed', BizDetails> = {
  takes: {
    name: 'Fade Theory Barbers',
    about: 'Sharp fades, beard work and hot towel shaves in Belconnen. Walk-ins welcome when we have a chair.',
    phone: '02 6251 4470',
    email: 'bookings@fadetheory.com.au',
    web: 'fadetheory.com.au',
    ig: '@fadetheorybarbers',
    abn: '27 613 990 418',
    addr: 'Shop 4, 24 Lathlain St, Belconnen ACT',
    park: 'Free 2-hour parking out the back',
    base: 'Belconnen',
    cats: ['Hair & barber'],
    mode: 'venue',
  },
  listed: {
    name: 'Kingston Remedial Massage',
    about: 'Remedial and relaxation massage in Kingston since 2015.',
    phone: '02 6295 1180',
    email: 'hello@kingstonremedial.com.au',
    web: 'kingstonremedial.com.au',
    ig: '@kingstonremedial',
    abn: '51 824 753 556',
    addr: '14 Jardine St, Kingston ACT',
    park: 'Street parking on Jardine St',
    base: 'Kingston',
    cats: ['Beauty & wellness'],
    mode: 'venue',
  },
};

/** Opening hours per weekday (Monday first): null when closed, otherwise one or two [open, close] ranges. */
export type DayHours = [number, number][] | null;

export const BIZ_HOURS: Record<'takes' | 'listed', DayHours[]> = {
  takes: [null, [[9, 18]], [[9, 18]], [[9, 13], [14, 20]], [[9, 18]], [[8, 16]], [[10, 15]]],
  listed: [null, [[9, 18]], [[9, 18]], [[9, 20]], [[9, 18]], [[9, 15]], null],
};

export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const OPEN_RANGE_HOURS = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];

/** 9 → "9:00 am", 13.5 → "1:30 pm". */
export const fmtClock = (h: number) => `${Math.floor(h) % 12 || 12}${h % 1 ? ':30' : ':00'}${h < 12 ? ' am' : ' pm'}`;

export const SPECIAL_DAYS: [string, string][] = [
  ['2026-12-25', 'Closed · Christmas Day'],
  ['2026-12-31', 'Open 9 am – 2 pm · New Year’s Eve'],
];
export const SPECIAL_KINDS = ['Closed', 'Open 9 am – 2 pm', 'Open late till 9 pm'] as const;

/** Placeholder photo tiles until real uploads exist. */
export const PHOTO_TILES = [palette.blue600, palette.blue500, palette.navy900, palette.slate600, palette.blue300, palette.navy700, tiles.caramel, tiles.sage];

export const LOCATION_MODES = [
  { key: 'venue', label: 'At my location' },
  { key: 'mobile', label: 'I go to customers' },
] as const;
export const TRAVEL_DISTANCES = ['10 km', '20 km', '30 km', 'Whole city'] as const;
export const TRAVEL_FEES = ['Free', 'A$10 flat', 'A$1 per km'] as const;

export const BOOKING_MODELS = [
  { key: 'book', title: 'Take bookings in WHA', sub: 'Customers book and pay in the app. Online calendar, deals, tickets and weekly payouts.', price: 'Free to join · small fee per paid booking' },
  { key: 'listed', title: 'List only', sub: 'Your page shows in WHA with Call and “Book on their website”. Keep your own booking system.', price: 'Free listing' },
] as const;

/** Single-choice settings with their options and default. */
export const SETTING_CHOICES = {
  lead: { label: 'Minimum notice', hint: 'How soon before a slot people can book', options: ['No minimum', '1 hour', '2 hours', '1 day'], def: '2 hours' },
  ahead: { label: 'Book up to', hint: 'How far ahead the calendar opens', options: ['2 weeks', '1 month', '2 months', '6 months'], def: '2 months' },
  slot: { label: 'Time slots every', options: ['15 min', '30 min', '1 hour'], def: '15 min' },
  cx: { label: 'Free cancellation up to', hint: 'After this, the fee below applies', options: ['2 hours', '12 hours', '24 hours', '48 hours'], def: '24 hours' },
  cxfee: { label: 'Late cancellation fee', options: ['No fee', '25%', '50%', 'Full price'], def: '50%' },
  ns: { label: 'No-show fee', options: ['No fee', '50%', 'Full price'], def: 'Full price' },
  pay: { label: 'Payout schedule', options: ['Daily', 'Weekly', 'Monthly'], def: 'Weekly' },
  travel: { label: 'How far you travel', options: TRAVEL_DISTANCES, def: '20 km' },
  fee: { label: 'Travel fee', options: TRAVEL_FEES, def: 'Free' },
} satisfies Record<string, { label: string; hint?: string; options: readonly string[]; def: string }>;
export type ChoiceKey = keyof typeof SETTING_CHOICES;

/** On/off settings: key, label, sub and default. */
export type SettingSwitch = { key: string; label: string; sub: string; def: boolean };
export const RULE_SWITCHES: SettingSwitch[] = [
  { key: 'auto', label: 'Confirm bookings automatically', sub: 'Turn off to approve each booking yourself', def: true },
  { key: 'pickPro', label: 'Let customers choose a team member', sub: 'Otherwise we assign whoever is free', def: true },
  { key: 'walk', label: 'Show “Walk-ins welcome”', sub: 'Adds a note to your page', def: true },
];
export const TAX_SWITCHES: SettingSwitch[] = [{ key: 'gst', label: 'Registered for GST', sub: 'Adds GST to invoices and reports', def: true }];
export const NOTIF_SWITCHES: SettingSwitch[] = [
  { key: 'n1', label: 'New bookings', sub: 'Push and email', def: true },
  { key: 'n2', label: 'Cancellations and changes', sub: 'Push and email', def: true },
  { key: 'n3', label: 'New reviews', sub: 'Push', def: true },
  { key: 'n4', label: 'Deals redeemed', sub: 'Push', def: false },
  { key: 'n5', label: 'Daily summary', sub: 'Email at 7 pm', def: true },
];

export const PAYOUT_ACCOUNT = { bank: 'Commonwealth Bank ···· 4821', holder: 'Fade Theory Barbers Pty Ltd', short: 'CBA ···· 4821' };

/** Hub rows that leave settings for another screen. */
export const SETTINGS_LINKS: Record<'team' | 'help', { label: string; sub: string; icon: IconName; href: Href }> = {
  team: { label: 'Team & permissions', sub: 'Roles, roster and time off', icon: 'users', href: '/biz/team' },
  help: { label: 'Help & support', sub: 'Chat with the WHA business team', icon: 'help', href: '/help' },
};

export const CLOSE_BIZ_TEXT =
  'Your page comes off WHA and nobody can book. Upcoming bookings are cancelled and refunded. Your personal account isn’t affected. To take a short break instead, use Pause bookings.';
