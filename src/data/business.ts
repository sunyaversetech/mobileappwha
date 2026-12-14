import type { ApiBusiness, ApiDeal, ApiEmployee, ApiHours, ApiReview, ApiService } from '@/api/services/businesses';
import { initials, shortName } from '@/lib/text';
import { auTimeZone, clock, DEFAULT_ZONE, zoned } from '@/lib/zone';
import type { SavedPlace } from './feed';
import type { Deal } from './promos';
import { DAY_NAMES, fmtMins, type Provider, type ProviderService, type ServiceGroup, type TeamMember } from './providers';

/** A team member who can be picked for a service. */
export type BookablePro = TeamMember & { id: string };

/** A review shown on the business page. */
export type ReviewView = { id: string; rating: number; text: string; name: string; by: string; userId: string | null; date: string; reply: string | null };

/** The business page and booking steps' view of a live business from the API. */
export type ProviderView = Provider & {
  id: string;
  /** IANA time zone the business's times are read in. */
  tz: string;
  phone: string;
  email: string;
  services: ApiService[];
  reviewList: ReviewView[];
  /** Where the business is, when it has been placed on the map. */
  coords: { lat: number; lng: number } | null;
};

/** "06:00 AM" → minutes after midnight. */
const hm = (t: string) => {
  const m = /(\d{1,2}):(\d{2})\s*(AM|PM)?/i.exec(t);
  if (!m) return null;
  let h = Number(m[1]) % 12;
  if (m[3]?.toUpperCase() === 'PM') h += 12;
  else if (!m[3]) h = Number(m[1]);
  return h * 60 + Number(m[2]);
};
const label = (mins: number) => clock(Math.floor(mins / 60) % 24, mins % 60);

/** Opening hours Monday → Sunday, and whether it's open now in the business's zone. */
function hoursOf(h: ApiHours | null, allDay: boolean, tz: string): Pick<Provider, 'hours' | 'open'> {
  if (allDay || h?.is24_7) return { hours: DAY_NAMES.map(() => 'Open 24 hours'), open: { now: true, next: 'Open 24 hours' } };
  const rows = DAY_NAMES.map((day) => h?.schedule.find((s) => s.day.toLowerCase() === day.toLowerCase()));
  const hours = rows.map((r) => {
    const a = r?.isOpen ? hm(r.openTime) : null;
    const b = r?.isOpen ? hm(r.closeTime) : null;
    return a != null && b != null ? `${label(a)} – ${label(b)}` : 'Closed';
  });
  if (!h) return { hours, open: { now: false, next: 'Hours not listed' } };
  const now = zoned(new Date(), tz);
  const today = rows[(now.weekday + 6) % 7];
  const mins = now.hour * 60 + now.minute;
  const a = today?.isOpen ? hm(today.openTime) : null;
  const b = today?.isOpen ? hm(today.closeTime) : null;
  if (a != null && b != null && mins >= a && mins < b) return { hours, open: { now: true, next: `Closes ${label(b)}` } };
  if (a != null && mins < a) return { hours, open: { now: false, next: `Opens ${label(a)}` } };
  return { hours, open: { now: false, next: 'Opens another day' } };
}

const POLICY: Record<NonNullable<ApiService['cancellation_policy']>, string> = {
  anytime: 'Free cancellation anytime',
  '2h': 'Free cancellation up to 2 hrs before',
  '5h': 'Free cancellation up to 5 hrs before',
  '10h': 'Free cancellation up to 10 hrs before',
  '24h': 'Free cancellation up to 24 hrs before',
  non_cancellable: 'Bookings can’t be cancelled',
};
export const policyText = (s?: ApiService) => (s?.cancellation_policy ? POLICY[s.cancellation_policy] : 'Set by the business');

const fullName = (e: ApiEmployee) => [e.full_name, e.last_name].filter(Boolean).join(' ');
const toPro = (e: ApiEmployee): BookablePro => ({ id: e._id, init: initials(fullName(e)) || '?', name: fullName(e), role: e.job_title ?? '' });

/** Active team members who do this service. */
export const teamFor = (s: ApiService | undefined): BookablePro[] =>
  (s?.assigned_employees ?? []).filter((e): e is ApiEmployee => typeof e === 'object' && !!e && e.is_active).map(toPro);

const toItem = (s: ApiService): ProviderService => ({
  id: s._id,
  name: s.name,
  dur: s.duration_type === 'not_fixed' ? 'Rest of the day' : fmtMins(s.base_duration || 60),
  desc: s.description ?? '',
  price: s.price_type === 'Free' ? 0 : s.base_price,
  from: s.price_type === 'From' || s.price_type === 'Custom',
  group: s.service_type === 'group_session',
});

/** "A$20" or "20%" badge for a deal. */
export function toDealView(d: ApiDeal): Deal {
  const pct = d.discount_percentage ?? 0;
  const left = d.max_redemptions ? d.max_redemptions - (d.current_redemptions ?? 0) : null;
  return {
    id: d._id,
    big: pct ? `${pct}%` : d.price ? `A$${d.price}` : 'DEAL',
    small: pct ? 'off' : (d.deals_for ?? 'deal'),
    tag: 'App exclusive',
    title: d.title,
    terms: d.terms_for_the_deal ?? d.description ?? '',
    ends: `Ends ${new Date(d.valid_till).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' })}`,
    left: left != null && left <= 20 ? `${Math.max(0, left)} left` : undefined,
    code: d.deal_code ?? '',
  };
}

export function toReview(r: ApiReview): ReviewView {
  const user = typeof r.user === 'object' && r.user ? r.user : null;
  const date = new Date(r.created_at).toLocaleDateString('en-AU', { month: 'short', year: 'numeric' });
  const name = shortName(user?.name || 'WHA member');
  return { id: r._id, rating: r.rating, text: r.comment, name, by: `${name} · ${date}`, userId: user?._id ?? (typeof r.user === 'string' ? r.user : null), date: r.created_at, reply: r.replies?.[0]?.text ?? null };
}

/** The business page as a saved place. */
export const businessPlace = (p: ProviderView): SavedPlace => ({
  id: p.id,
  title: p.name,
  img: p.img,
  focusY: p.focusY,
  icon: 'building',
  kind: p.meta,
  meta: p.reviews ? `★ ${p.rating} · ${p.reviews} reviews` : 'No reviews yet',
});

/** Builds the business page from the API's business, reviews and deals. */
export function toProvider(b: ApiBusiness, reviews: ApiReview[], deals: ApiDeal[]): ProviderView {
  const tz = auTimeZone(b.latitude, b.longitude) ?? DEFAULT_ZONE;
  const live = b.services.filter((s) => s.is_active);
  const byGroup = new Map<string, ProviderService[]>();
  for (const s of live) {
    const g = s.category?.trim() || 'Services';
    byGroup.set(g, [...(byGroup.get(g) ?? []), toItem(s)]);
  }
  const groups: ServiceGroup[] = [...byGroup].map(([title, items]) => ({ title, items }));
  const team = new Map<string, BookablePro>();
  for (const s of live) for (const p of teamFor(s)) team.set(p.id, p);
  const list = reviews.map(toReview);
  const avg = list.length ? list.reduce((a, r) => a + r.rating, 0) / list.length : 0;
  const city = b.city_name ?? b.city ?? '';

  return {
    id: b._id,
    tz,
    coords: b.latitude != null && b.longitude != null ? { lat: b.latitude, lng: b.longitude } : null,
    phone: b.phone_number ?? '',
    email: b.email ?? '',
    services: live,
    reviewList: list,
    name: b.business_name,
    img: b.image || b.venue_images?.[0] || null,
    focusY: 50,
    rating: avg ? avg.toFixed(1) : '–',
    reviews: list.length,
    meta: [b.business_category, city].filter(Boolean).join(' · '),
    mode: 'venue',
    ...hoursOf(b.hours, !!b.is24_7, tz),
    suburbs: [],
    travel: '',
    place: { title: b.business_name, sub: b.location ?? city },
    policy: policyText(live[0]),
    deals: deals.map(toDealView),
    groups,
    sel: [],
    team: [...team.values()],
    about: b.seo_description ?? '',
    area: city,
    times: [],
    gallery: (b.portfolio_images ?? []).map((img, i) => ({ img, title: `Photo ${i + 1}`, tag: 'Portfolio', svc: '' })),
    review: list[0] ? { text: list[0].text, by: list[0].by } : undefined,
  };
}
