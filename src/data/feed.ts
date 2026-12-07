import type { ImageKey } from '@/assets/images';
import { palette, tiles, type IconName } from '@/theme';
import {
  CANBERRA,
  catalog,
  dayNum,
  dayOffset,
  events,
  fmtDay,
  fmtKm,
  fmtTime,
  groupCategory,
  groupIcon,
  km,
  monUpper,
  NOW,
  services,
  suburb,
  WEEKDAYS,
  type CatalogItem,
  type GeoPoint,
} from './catalog';

/** Deterministic hash used by the design to vary signals per item. */
export const hash = (n: string) => {
  let x = [...n].reduce((a, ch) => Math.imul(a ^ ch.charCodeAt(0), 2654435761) >>> 0, 2166136261);
  x ^= x >>> 15;
  x = Math.imul(x, 2246822519) >>> 0;
  x ^= x >>> 13;
  return (x >>> 0) % 10007;
};

export const DEAL: Record<string, string> = {
  s1: '15% off',
  s3: '20% off first clean',
  s5: '20% off first cut',
  s9: '15% off',
  s14: 'Free first lesson',
  s15: '15% off first session',
  e7: '2-for-1 entry',
  e14: '10% off tickets',
};

export type SignalKind = 'live' | 'hot' | 'info';
export const signalColor: Record<SignalKind, string> = { live: palette.green500, hot: palette.amber600, info: palette.blue500 };

export type Lens = 'today' | 'weekend' | 'any';

/** Everything a feed card needs to render one event or service. */
export type FeedCard = {
  id: string;
  item: CatalogItem;
  title: string;
  img?: ImageKey;
  focusY?: number;
  icon: IconName;
  kindLabel: string;
  hasDate: boolean;
  day: string;
  mon: string;
  sig1: string;
  sig2: string;
  kind: SignalKind;
  right: string;
  line1: string;
  rank?: number;
  tag?: string;
  pitch?: string;
};

const distanceFrom = (it: CatalogItem, from: GeoPoint) => km(from, it);
const minsUntil = (it: CatalogItem) => (it.ev ? (it.start.getTime() - NOW.getTime()) / 60000 : 0);

export const lensOk = (it: CatalogItem, lens: Lens) => {
  if (!it.ev) return lens !== 'today' || !it.listed;
  const m = minsUntil(it);
  const off = dayOffset(it.start);
  if (m < -240) return false;
  return lens === 'today' ? off === 0 : lens === 'weekend' ? off === 1 || off === 2 : true;
};

export function toCard(it: CatalogItem, lens: Lens = 'any', from: GeoPoint = CANBERRA): FeedCard {
  const h = hash(it.id);
  const m = minsUntil(it);
  const live = it.ev && m <= 0 && m > -240;
  const going = 12 + ((h >> 3) % 240);
  let sig1: string;
  let sig2: string;
  let kind: SignalKind;
  if (it.ev) {
    if (live) {
      sig1 = 'Happening now';
      kind = 'live';
    } else if (m > 0 && m <= 180) {
      sig1 = 'Starts in ' + (m < 60 ? Math.round(m) + ' min' : Math.round(m / 60) + ' hr');
      kind = 'live';
    } else if (DEAL[it.id]) {
      sig1 = DEAL[it.id] + ' in the app';
      kind = 'hot';
    } else if (it.num && h % 5 < 2) {
      sig1 = 'Only ' + (3 + (h % 9)) + ' tickets left';
      kind = 'hot';
    } else if (h % 5 === 2) {
      sig1 = 3 + (h % 14) + ' friends of friends going';
      kind = 'info';
    } else {
      sig1 = going + ' going';
      kind = 'info';
    }
    sig2 =
      kind === 'info'
        ? h % 2
          ? 4 + ((h >> 2) % 30) + ' people saved this today'
          : it.num
            ? 'Selling fast this week'
            : 'Free · register to save a spot'
        : going + ' going' + (live ? ' · on until ' + (((it.start.getHours() + 4) % 12) || 12) + ':00 pm' : '');
  } else {
    const slot = { today: 'Slots today from 6:15 pm', weekend: 'Free Sat 9:00 am', any: 'Next free tomorrow 9:00 am' }[lens];
    if (it.listed) {
      sig1 = DEAL[it.id] ? DEAL[it.id] + ' with app code' : 'Popular nearby';
      kind = DEAL[it.id] ? 'hot' : 'info';
      sig2 = 'Books on their website';
    } else if (DEAL[it.id]) {
      sig1 = DEAL[it.id] + (h % 2 ? ' · ends in ' + (2 + (h % 6)) + 'h' : '');
      kind = 'hot';
      sig2 = slot;
    } else {
      sig1 = 'Booked ' + (2 + (h % 11)) + ' times today';
      kind = 'info';
      sig2 = slot;
    }
  }
  const d = distanceFrom(it, from);
  const dist = !it.ev && it.mobile && d <= 40 ? 'Comes to you' : fmtKm(d);
  return {
    id: it.id,
    item: it,
    title: it.title,
    img: it.img,
    focusY: it.focusY,
    icon: groupIcon[it.group] ?? 'sparkle',
    kindLabel: it.type,
    hasDate: it.ev,
    day: it.ev ? dayNum(it.start) : '',
    mon: it.ev ? monUpper(it.start) : '',
    sig1,
    sig2,
    kind,
    right: it.ev ? (it.num ? 'A$' + it.num : 'Free') : '★ ' + it.rating,
    line1: it.ev
      ? `${fmtTime(it.start)} · ${suburb(it.place)} · ${fmtKm(d)}`
      : `${it.type} · ${dist} · ${it.listed ? 'Listing' : 'From A$' + it.num}`,
  };
}

// ---------- deals ----------

export type Deal = { big: string; small: string; title: string; biz: string; ends: string; serviceId: string };
export const DEALS: Deal[] = [
  { big: '20%', small: 'off', title: '20% off your first cut', biz: 'Fade Theory Barbers · 4 km', ends: 'Ends Sun', serviceId: 's5' },
  { big: '15%', small: 'off', title: '15% off your first session', biz: 'Lumen Photography · comes to you', ends: 'Ends 31 Jan', serviceId: 's15' },
  { big: '20%', small: 'off', title: '20% off your first clean', biz: 'Sparkle & Shine · Belconnen', ends: 'Ends in 5h', serviceId: 's3' },
  { big: '15%', small: 'off', title: '15% off a 60-min massage', biz: 'Kingston Remedial · 13 km', ends: '12 left', serviceId: 's9' },
];

// ---------- places to eat ----------

export type EatPlace = { n: number; title: string; meta: string; rating: string; bg: string; sig: string; hot: boolean };
export const EAT: EatPlace[] = (
  [
    ['Himalayan Momo Bar', 'Nepalese · Belconnen', '4.9', tiles.ember, 'Free drink with WHA-MOMO'],
    ['Lantern Dumpling House', 'Chinese · Dickson', '4.8', tiles.plum, 'Open late Fri & Sat'],
    ['Saffron Table', 'Indian · Kingston', '4.8', tiles.saffron, '10% off with WHA-SAFFRON'],
    ['Sweet Ember Gelato', 'Dessert · Manuka', '4.8', tiles.rose, 'Queue moves fast after 8 pm'],
    ['Kopi & Co.', 'Café · Braddon', '4.7', tiles.cocoa, 'Best flat white in Braddon'],
    ['Harbour & Hearth', 'Modern Australian · Kingston Foreshore', '4.7', tiles.ocean, 'Lake views · book ahead'],
    ['Little Napoli', 'Pizza · Manuka', '4.6', tiles.basil, 'Wood-fired · kids eat free Tue'],
    ['Bánh Mì Brothers', 'Vietnamese · Civic', '4.6', tiles.olive, 'Lunch under A$15'],
    ['The Green Fork', 'Vegan · Braddon', '4.6', tiles.jade, 'Plant-based brunch'],
    ['Seoul Grill', 'Korean BBQ · Gungahlin', '4.5', tiles.grape, 'Great for groups'],
  ] as const
).map(([title, meta, rating, bg, sig], i) => ({ n: i + 1, title, meta, rating, bg, sig, hot: /off|Free/.test(sig) }));

// ---------- collections ----------

export type CollectionKey = 'eat' | 'free' | 'date' | 'kids' | 'music' | 'treat';
export type Collection = { key: CollectionKey; title: string; sub: string; img: ImageKey; bg: string; icon: IconName; items: CatalogItem[] };

const evAny = (it: CatalogItem) => lensOk(it, 'any');

export const COLLECTIONS: Collection[] = [
  { key: 'eat', title: 'Top 10 places to eat', sub: 'Local favourites, picked by the WHA team', img: 'eventStreetFood', bg: tiles.caramel, icon: 'utensils', items: [] },
  { key: 'free', title: 'Free things to do', sub: 'Great days out that cost nothing', img: 'eventJazz', bg: tiles.sage, icon: 'gift', items: catalog.filter((it) => it.ev && !it.num && evAny(it)) },
  { key: 'date', title: 'Date night ideas', sub: 'Gigs, comedy, food and a little pampering', img: 'eventNightMarket', bg: tiles.blush, icon: 'heart', items: catalog.filter((it) => (it.ev ? ['Music', 'Nightlife', 'Arts', 'Food'].includes(it.group) && evAny(it) : it.type === 'Massage')) },
  { key: 'kids', title: 'Kids & family', sub: 'Holiday fun for little ones', img: 'eventMovieNight', bg: tiles.midnight, icon: 'family', items: catalog.filter((it) => (it.ev ? ['Family', 'Sports'].includes(it.group) && evAny(it) : ['Swimming', 'Tutoring'].includes(it.type))) },
  { key: 'music', title: 'Live music', sub: 'Gigs, DJs and jazz around town', img: 'nightOwls', bg: tiles.indigo, icon: 'music', items: catalog.filter((it) => it.ev && ['Music', 'Nightlife'].includes(it.group) && evAny(it)) },
  { key: 'treat', title: 'Treat yourself', sub: 'Massages, nails, brows and a new look', img: 'massageStudio', bg: tiles.mauve, icon: 'star', items: catalog.filter((it) => !it.ev && ['Beauty', 'Photography'].includes(it.group)) },
];
export const collectionCount = (c: Collection) => (c.key === 'eat' ? EAT.length : c.items.length);

// ---------- explore feed blocks ----------

export type ExploreTab = 'all' | 'events' | 'services';
export type SortKey = 'rec' | 'soon' | 'near' | 'rate';
export const SORTS: { key: SortKey; label: string }[] = [
  { key: 'rec', label: 'Recommended' },
  { key: 'soon', label: 'Soonest' },
  { key: 'near', label: 'Nearest' },
  { key: 'rate', label: 'Highest rated' },
];
export const LENSES: { key: Lens; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'weekend', label: 'This weekend' },
  { key: 'any', label: 'Any time' },
];

export type ExploreFilters = { sort: SortKey; lens: Lens; cats: string[]; free: boolean; inApp: boolean };
export const DEFAULT_FILTERS: ExploreFilters = { sort: 'rec', lens: 'any', cats: [], free: false, inApp: false };
export const filterCount = (f: ExploreFilters) => (f.sort !== 'rec' ? 1 : 0) + (f.lens !== 'any' ? 1 : 0) + f.cats.length + (f.free ? 1 : 0) + (f.inApp ? 1 : 0);

export type FeedBlock =
  | { type: 'day'; title: string; sub: string; items: FeedCard[] }
  | { type: 'rail'; title: string; sub: string; items: FeedCard[]; ranked?: boolean }
  | { type: 'deals'; title: string; items: Deal[] }
  | { type: 'featured'; title: string; items: FeedCard[] }
  | { type: 'collections'; title: string; sub: string; items: Collection[] }
  | { type: 'top'; eyebrow: string; title: string; items: EatPlace[] };

const dayTitle = (d: Date) => {
  const o = dayOffset(d);
  return o === 0 ? (d.getHours() >= 17 ? 'Tonight' : 'Today') : o === 1 ? 'Tomorrow' : o < 7 ? WEEKDAYS[d.getDay()] : fmtDay(d);
};

const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;

/** Filtered pool for a tab + filter set (matches the design's POOL). */
export function explorePool(tab: ExploreTab, f: ExploreFilters, query = '') {
  const q = query.trim().toLowerCase().replace(/s$/, '');
  const words = q.split(/\s+/).filter(Boolean);
  return catalog.filter((it) => {
    if (tab === 'events' && !it.ev) return false;
    if (tab === 'services' && it.ev) return false;
    if (f.cats.length && !f.cats.includes(groupCategory[it.group] ?? it.group)) return false;
    if (f.free && !(it.ev && !it.num)) return false;
    if (f.inApp && (it.ev ? it.ticketing === 'external' : it.listed)) return false;
    if (words.length) {
      const hay = `${it.title} ${it.group} ${it.type} ${it.ev ? it.place : it.meta} ${groupCategory[it.group] ?? ''}`.toLowerCase();
      if (!words.some((w) => hay.includes(w.replace(/s$/, '')))) return false;
    }
    return true;
  });
}

export function exploreBlocks(tab: ExploreTab, f: ExploreFilters, query = ''): { blocks: FeedBlock[]; total: number; curated: boolean } {
  const lens = f.lens;
  const pool = explorePool(tab, f, query);
  const curated = tab === 'all' && filterCount(f) === 0 && !query.trim();
  const card = (it: CatalogItem) => toCard(it, lens);
  const blocks: FeedBlock[] = [];

  if (curated) {
    const feat = (
      [
        ['e6', 'Featured', 'Free · bring a candle'],
        ['s15', 'New on WHA', '15% off your first session'],
        ['e7', 'Featured', 'Food, music and fireworks'],
        ['c', 'Sponsored', 'Tickets selling fast'],
        ['s5', 'App deal', '20% off your first cut'],
      ] as const
    ).flatMap(([id, tag, pitch]) => {
      const it = catalog.find((x) => x.id === id);
      return it ? [{ ...card(it), tag, pitch }] : [];
    });
    blocks.push({ type: 'featured', title: 'Featured', items: feat });
    blocks.push({ type: 'collections', title: 'Collections', sub: 'Hand-picked by WHA', items: COLLECTIONS.filter((c) => collectionCount(c) > 0) });
    const wk = events.filter((it) => lensOk(it, 'weekend')).sort((a, b) => a.start.getTime() - b.start.getTime());
    if (wk.length) blocks.push({ type: 'rail', title: 'This weekend', sub: plural(wk.length, 'event'), items: wk.map(card) });
    blocks.push({ type: 'top', eyebrow: 'WHA list', title: 'Top 10 places to eat', items: EAT.slice(0, 5) });
    blocks.push({ type: 'deals', title: 'Top deals', items: DEALS });
    const pop = (it: CatalogItem) => 12 + ((hash(it.id) >> 3) % 240);
    const trending = events
      .filter((it) => lensOk(it, 'any'))
      .sort((a, b) => pop(b) - pop(a))
      .slice(0, 5)
      .map((it, i) => ({ ...card(it), rank: i + 1 }));
    blocks.push({ type: 'rail', title: 'Trending now', sub: 'Most saved this week', items: trending, ranked: true });
    const fresh = ['s15', 's20', 's16', 's17', 's7'].flatMap((id) => services.filter((s) => s.id === id)).map(card);
    blocks.push({ type: 'rail', title: 'New on WHA', sub: 'Just joined', items: fresh });
    return { blocks, total: catalog.length, curated };
  }

  const inLens = pool.filter((it) => lensOk(it, lens));
  const evIn = inLens.flatMap((it) => (it.ev ? [it] : [])).sort((a, b) => a.start.getTime() - b.start.getTime());
  const svIn = inLens
    .flatMap((it) => (!it.ev ? [it] : []))
    .sort((a, b) => (DEAL[b.id] ? 1 : 0) - (DEAL[a.id] ? 1 : 0) || (a.listed ? 1 : 0) - (b.listed ? 1 : 0) || parseFloat(b.rating) - parseFloat(a.rating));
  const total = evIn.length + svIn.length;

  if (f.sort !== 'rec') {
    const rating = (it: CatalogItem) => (!it.ev ? parseFloat(it.rating) : 4.3 + (hash(it.id) % 7) / 10);
    const reviews = (it: CatalogItem) => (!it.ev ? it.reviews : 0);
    const cmp = {
      soon: (a: CatalogItem, b: CatalogItem) => (a.ev ? a.start.getTime() : Infinity) - (b.ev ? b.start.getTime() : Infinity),
      near: (a: CatalogItem, b: CatalogItem) => km(CANBERRA, a) - km(CANBERRA, b),
      rate: (a: CatalogItem, b: CatalogItem) => rating(b) - rating(a) || reviews(b) - reviews(a),
    }[f.sort];
    const flat = [...evIn, ...svIn].sort(cmp);
    if (flat.length) blocks.push({ type: 'day', title: SORTS.find((s) => s.key === f.sort)!.label, sub: plural(flat.length, 'pick'), items: flat.map(card) });
  } else {
    const byDay = new Map<string, typeof evIn>();
    evIn.forEach((it) => {
      const k = it.start.toDateString();
      byDay.set(k, [...(byDay.get(k) ?? []), it]);
    });
    byDay.forEach((list) => {
      const d = list[0].start;
      blocks.push({ type: 'day', title: dayTitle(d), sub: `${fmtDay(d)} · ${plural(list.length, 'event')}`, items: list.map(card) });
    });
    if (svIn.length) {
      const svTitle = lens === 'today' ? 'Book for today' : lens === 'any' ? 'Book a local pro' : 'Book for this weekend';
      const svSub = plural(svIn.length, 'service');
      if (tab === 'services' || !evIn.length) blocks.push({ type: 'day', title: svTitle, sub: svSub, items: svIn.map(card) });
      else blocks.splice(Math.min(1, blocks.length), 0, { type: 'rail', title: svTitle, sub: svSub, items: svIn.slice(0, 8).map(card) });
    }
    const deals = DEALS.filter((d) => tab !== 'events' && pool.some((it) => it.id === d.serviceId));
    if (deals.length && blocks.length) blocks.splice(Math.min(2, blocks.length), 0, { type: 'deals', title: 'Deals near you', items: deals });
  }

  if (!total) {
    const near = catalog
      .filter((it) => (it.ev ? lensOk(it, 'any') : true) && (tab === 'events' ? it.ev : tab === 'services' ? !it.ev : true))
      .filter((it) => km(CANBERRA, it) <= 25 || (!it.ev && it.mobile && km(CANBERRA, it) <= 40))
      .sort((a, b) => km(CANBERRA, a) - km(CANBERRA, b))
      .slice(0, 8);
    if (near.length) blocks.push({ type: 'day', title: 'Popular near you', sub: plural(near.length, 'pick'), items: near.map(card) });
  }
  return { blocks, total, curated };
}

/** Count used by the filter sheet's "Show N results" button. */
export const resultCount = (tab: ExploreTab, f: ExploreFilters) => explorePool(tab, f).filter((it) => lensOk(it, f.lens)).length;

export const CITIES = [
  { name: 'Canberra', state: 'ACT', lat: -35.2809, lng: 149.13 },
  { name: 'Sydney', state: 'NSW', lat: -33.8688, lng: 151.2093 },
  { name: 'Melbourne', state: 'VIC', lat: -37.8136, lng: 144.9631 },
  { name: 'Brisbane', state: 'QLD', lat: -27.4698, lng: 153.0251 },
  { name: 'Newcastle', state: 'NSW', lat: -32.9283, lng: 151.7817 },
  { name: 'Adelaide', state: 'SA', lat: -34.9285, lng: 138.6007 },
  { name: 'Perth', state: 'WA', lat: -31.9505, lng: 115.8605 },
  { name: 'Hobart', state: 'TAS', lat: -42.8821, lng: 147.3272 },
];
