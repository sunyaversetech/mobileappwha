import type { ImageSource } from '@/assets/images';
import type { ApiFeedBlock, Card, CollectionTile, DealCard, Feed } from '@/api/services/whatsOn';
import { palette, tiles, type IconName } from '@/theme';
import { icons } from '@/theme/icons';

/** Deterministic hash used by the design to vary demo values per item. */
export const hash = (n: string) => {
  let x = [...n].reduce((a, ch) => Math.imul(a ^ ch.charCodeAt(0), 2654435761) >>> 0, 2166136261);
  x ^= x >>> 15;
  x = Math.imul(x, 2246822519) >>> 0;
  x ^= x >>> 13;
  return (x >>> 0) % 10007;
};

export type SignalKind = 'live' | 'hot' | 'info';
export const signalColor: Record<SignalKind, string> = { live: palette.green500, hot: palette.amber600, info: palette.blue500 };

export type Lens = 'today' | 'weekend' | 'any';

/** What a card opens: an event page or a business page. */
export type ItemRef = { kind: 'event' | 'service'; id: string };

/** Everything a feed card needs to render one event or service. */
export type FeedCard = {
  id: string;
  ref: ItemRef;
  title: string;
  img?: ImageSource;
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
  saved: boolean;
  rank?: number;
  tag?: string;
  pitch?: string;
};

/** A business saved on this device (the account's saved list can't hold businesses yet). */
export type SavedPlace = { id: string; title: string; img: ImageSource | null; focusY?: number; icon: IconName; kind: string; meta: string };

/** A feed card's business as a saved place. */
export const cardPlace = (c: FeedCard): SavedPlace => ({ id: c.id, title: c.title, img: c.img ?? null, focusY: c.focusY, icon: c.icon, kind: c.kindLabel, meta: [c.right, c.sig1].filter(Boolean).join(' · ') });

export type Deal = { id: string; big: string; small: string; title: string; biz: string; ends: string; businessId: string };

export type Collection = { key: string; title: string; sub: string; img: ImageSource | null; bg: string; icon: IconName; count: number; ranked: boolean };

// ---------- explore filters ----------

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
  | { type: 'top'; eyebrow: string; title: string; collection: string; count: number; items: FeedCard[] };

/** The 12 shared categories, in filter-sheet order (labels as the API names them). */
export const CATEGORY_ICON: Record<string, IconName> = {
  music: 'music',
  arts: 'palette',
  food: 'food',
  family: 'heartFamily',
  sports: 'ball',
  festivals: 'party',
  community: 'community',
  beauty: 'drop',
  home: 'cleaning',
  lessons: 'graduation',
  photography: 'cameraAlt',
  religious: 'temple',
};

const iconFor = (category: string): IconName => CATEGORY_ICON[category] ?? 'sparkle';
const asIcon = (name: string | null, fallback: IconName): IconName => (name && name in icons ? (name as IconName) : fallback);

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const money = (n: number) => `A$${Number.isInteger(n) ? n : n.toFixed(2)}`;
const fmtKm = (d: number | null) => (d === null ? null : d < 1 ? `${Math.round(d * 1000)} m` : `${d < 10 ? d.toFixed(1) : Math.round(d)} km`);
const join = (...parts: (string | null | undefined | false)[]) => parts.filter(Boolean).join(' · ');

/** API card › the design's feed card. */
export function toFeedCard(c: Card & { rank?: number; tag?: string; pitch?: string }): FeedCard {
  const base = {
    id: c.id,
    // Event pages load by slug; business pages by id.
    ref: { kind: c.kind, id: c.kind === 'event' ? (c.slug ?? c.id) : c.id } as ItemRef,
    title: c.title,
    img: c.image ?? undefined,
    icon: iconFor(c.category),
    kindLabel: c.type,
    sig1: c.signal.text,
    sig2: c.signal2?.text ?? '',
    kind: c.signal.kind,
    saved: !!c.saved,
    rank: c.rank,
    tag: c.tag,
    pitch: c.pitch,
  };
  if (c.kind === 'event') {
    const [, m, d] = c.local_date.split('-');
    return {
      ...base,
      hasDate: true,
      day: String(Number(d)),
      mon: MONTHS[Number(m) - 1] ?? '',
      right: c.free ? 'Free' : c.price_from !== null ? money(c.price_from) : '',
      line1: join(c.all_day ? null : c.time_text, c.location_tba ? 'Venue TBA' : (c.area ?? c.place), fmtKm(c.distance_km)),
    };
  }
  return {
    ...base,
    hasDate: false,
    day: '',
    mon: '',
    right: c.rating !== null ? `★ ${c.rating.toFixed(1)}` : '',
    line1: join(c.type, c.comes_to_you ? 'Comes to you' : (fmtKm(c.distance_km) ?? c.area), c.listed ? 'Listing' : c.price_from !== null ? `From ${money(c.price_from)}` : null),
  };
}

export function toDeal(d: DealCard): Deal {
  return {
    id: d.id,
    big: d.big,
    small: d.small,
    title: d.title,
    biz: join(d.business.name, fmtKm(d.distance_km) ?? d.area),
    ends: d.ends_text,
    businessId: d.business.id,
  };
}

const COLLECTION_BG = [tiles.caramel, tiles.sage, tiles.blush, tiles.midnight, tiles.indigo, tiles.mauve];

export function toCollection(c: CollectionTile, i = 0): Collection {
  return {
    key: c.key,
    title: c.title,
    sub: c.subtitle,
    img: c.image,
    bg: c.color ?? COLLECTION_BG[i % COLLECTION_BG.length],
    icon: asIcon(c.icon, 'sparkle'),
    count: c.count,
    ranked: c.ranked,
  };
}

export function toBlock(b: ApiFeedBlock): FeedBlock {
  switch (b.type) {
    case 'featured':
      return { type: 'featured', title: b.title, items: b.items.map(toFeedCard) };
    case 'collections':
      return { type: 'collections', title: b.title, sub: b.sub, items: b.items.map(toCollection) };
    case 'rail':
      return { type: 'rail', title: b.title, sub: b.sub, items: b.items.map(toFeedCard), ranked: b.ranked };
    case 'day':
      return { type: 'day', title: b.title, sub: b.sub, items: b.items.map(toFeedCard) };
    case 'deals':
      return { type: 'deals', title: b.title, items: b.items.map(toDeal) };
    case 'top':
      return { type: 'top', eyebrow: b.eyebrow, title: b.title, collection: b.collection, count: b.count, items: b.items.map(toFeedCard) };
  }
}

export const toFeed = (f: Feed) => ({ blocks: f.blocks.map(toBlock), total: f.total, curated: f.curated, fallback: f.fallback });

/** Cities the What's On API knows by name. */
export const CITIES = [
  { name: 'Canberra', state: 'ACT', lat: -35.2809, lng: 149.13 },
  { name: 'Sydney', state: 'NSW', lat: -33.8688, lng: 151.2093 },
  { name: 'Melbourne', state: 'VIC', lat: -37.8136, lng: 144.9631 },
  { name: 'Brisbane', state: 'QLD', lat: -27.4698, lng: 153.0251 },
  { name: 'Newcastle', state: 'NSW', lat: -32.9283, lng: 151.7817 },
  { name: 'Adelaide', state: 'SA', lat: -34.9285, lng: 138.6007 },
  { name: 'Perth', state: 'WA', lat: -31.9505, lng: 115.8605 },
  { name: 'Hobart', state: 'TAS', lat: -42.8821, lng: 147.3272 },
  { name: 'Darwin', state: 'NT', lat: -12.4634, lng: 130.8456 },
  { name: 'Gold Coast', state: 'QLD', lat: -28.0167, lng: 153.4 },
  { name: 'Wollongong', state: 'NSW', lat: -34.4278, lng: 150.8931 },
  { name: 'Geelong', state: 'VIC', lat: -38.1499, lng: 144.3617 },
];
