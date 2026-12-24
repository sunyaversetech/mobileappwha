import type { ServiceCategory, ServiceInput } from '@/api/services/bizCatalog';
import type { ApiService } from '@/api/services/businesses';
import { aud } from '@/lib/booking';
import { fmtDur, type PriceType } from './biz';

/** Services without a category sit under this heading. */
export const UNCATEGORISED = 'Uncategorised';

type PayMode = NonNullable<ApiService['payment_mode']>;
type CancelRule = NonNullable<ApiService['cancellation_policy']>;

/** The service sheet. `g` is the category's name; `team` holds team members' ids. */
export type ServiceForm = {
  name: string;
  price: string;
  dur: number;
  buf: number;
  team: string[];
  g: string;
  newCat: string;
  newCatOn: boolean;
  desc: string;
  ptype: PriceType;
  /** Kept as it is: the form doesn't edit it, but every save must send it. */
  durType: ApiService['duration_type'];
  online: boolean;
  pay: PayMode;
  deposit: number;
  cancel: CancelRule;
};

const DEFAULT_DEPOSIT = 20;

/** How customers pay for a service in the app (the website only takes payment at the venue). */
export const payOptions = (deposit: number): { key: PayMode; label: string }[] => [
  { key: 'venue', label: 'Pay at the venue' },
  { key: 'app', label: 'Pay in the app' },
  { key: 'app_or_venue', label: 'In the app or at the venue' },
  { key: 'deposit', label: `${deposit}% deposit in the app` },
];

export const CANCEL_OPTIONS: { key: CancelRule; label: string }[] = [
  { key: 'anytime', label: 'Any time' },
  { key: '2h', label: 'Up to 2 hrs before' },
  { key: '5h', label: 'Up to 5 hrs before' },
  { key: '10h', label: 'Up to 10 hrs before' },
  { key: '24h', label: 'Up to 24 hrs before' },
  { key: 'non_cancellable', label: 'Can’t cancel' },
];

const PRICE_TYPE: Record<PriceType, ApiService['price_type']> = { fixed: 'Fixed', from: 'From', free: 'Free' };
const priceTypeOf = (s: ApiService): PriceType => (s.price_type === 'From' ? 'from' : s.price_type === 'Free' ? 'free' : 'fixed');

export const teamIdsOf = (s: ApiService) => (s.assigned_employees ?? []).map((e) => (typeof e === 'string' ? e : e._id));
/** A service's category record: by id, or by name for services saved before categories had ids. */
const recordOf = (s: ApiService, cats: ServiceCategory[]) => cats.find((c) => c._id === s.category_id) ?? cats.find((c) => c.name === s.category?.trim());
/** The heading a service sits under on the menu (as the website files it). */
export const categoryOf = (s: ApiService, cats: ServiceCategory[]) => recordOf(s, cats)?.name ?? UNCATEGORISED;
export const categoryNamed = (name: string, cats: ServiceCategory[]) => cats.find((c) => c.name === name) ?? null;

export const blankService = (g: string, team: string[]): ServiceForm => ({
  name: '',
  price: '',
  dur: 30,
  buf: 0,
  team,
  g,
  newCat: '',
  newCatOn: false,
  desc: '',
  ptype: 'fixed',
  durType: 'fixed',
  online: true,
  pay: 'venue',
  deposit: DEFAULT_DEPOSIT,
  cancel: 'anytime',
});

export const formOf = (s: ApiService, cats: ServiceCategory[]): ServiceForm => ({
  ...blankService(recordOf(s, cats)?.name ?? '', teamIdsOf(s)),
  name: s.name,
  price: s.base_price ? String(s.base_price) : '',
  dur: s.base_duration,
  buf: s.buffer_time ?? 0,
  desc: s.description ?? '',
  ptype: priceTypeOf(s),
  durType: s.duration_type === 'not_fixed' ? 'not_fixed' : 'fixed',
  online: s.is_active,
  pay: s.payment_mode ?? 'venue',
  deposit: s.deposit_percent ?? DEFAULT_DEPOSIT,
  cancel: s.cancellation_policy ?? 'anytime',
});

/** The category a new one in the sheet would add (saved before the service). */
export const newCategoryOf = (f: ServiceForm) => (f.newCatOn && f.newCat.trim() ? f.newCat.trim() : undefined);

/** The form as the service routes take it. A listed business doesn't take bookings, so team, payment and cancelling aren't sent. */
export function serviceInput(f: ServiceForm, listed: boolean, cats: ServiceCategory[]): ServiceInput {
  const cat = categoryNamed(f.g, cats);
  const base: ServiceInput = {
    name: f.name.trim(),
    description: f.desc.trim(),
    category: cat?.name ?? '',
    category_id: cat?._id ?? null,
    price_type: PRICE_TYPE[f.ptype],
    base_price: f.ptype === 'free' ? 0 : Number(f.price.replace(',', '.')) || 0,
    base_duration: f.dur,
    duration_type: f.durType,
    buffer_time: f.buf,
    is_active: f.online,
  };
  if (listed) return base;
  return { ...base, assigned_employees: f.team, payment_mode: f.pay, cancellation_policy: f.cancel, ...(f.pay === 'deposit' ? { deposit_percent: f.deposit } : {}) };
}

/** A copy of a service under a new name (names are unique within a business). */
export const copyInput = (s: ApiService, listed: boolean, cats: ServiceCategory[]): ServiceInput => serviceInput({ ...formOf(s, cats), name: `${s.name} (copy)` }, listed, cats);

export const priceText = (s: ApiService) => (s.price_type === 'Free' ? 'Free' : `${s.price_type === 'From' ? 'From ' : ''}${aud(s.base_price)}`);

/** "45 min + 10 min clean-up · 2 team · Hidden". */
export function serviceMeta(s: ApiService, listed: boolean) {
  const team = teamIdsOf(s).length;
  return [
    s.duration_type === 'not_fixed' ? 'Rest of the day' : fmtDur(s.base_duration) + (s.buffer_time ? ` + ${s.buffer_time} min clean-up` : ''),
    team && !listed ? `${team} team` : '',
    s.is_active ? '' : 'Hidden',
  ]
    .filter(Boolean)
    .join(' · ');
}

/** The duration chips, with the service's own length first when it isn't one of them. */
export const withValue = (options: readonly number[], v: number) => (options.includes(v) ? [...options] : [v, ...options]);
