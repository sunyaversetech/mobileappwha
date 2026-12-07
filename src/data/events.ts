import { CANBERRA, MONTHS, NOW, WEEKDAYS, events, fmtTime, km, type EventItem, type Ticketing } from './catalog';
import { hash } from './feed';

/** An app-only deal attached to an event (EventDetail › Deals). */
export type EventDeal = { id: string; big: string; small: string; tag: string; title: string; terms: string; ends: string; left?: string; code: string };

/** One ticket type on the Tickets step. */
export type TicketTier = { id: string; name: string; note: string; price: number; tag?: string; soldOut?: boolean };

export type Organiser = { name: string; meta: string; bio: string; phone: string; email: string };

/** Everything EventDetail and the ticket flow show for one event. */
export type EventInfo = {
  ev: EventItem;
  mode: Ticketing;
  kicker: string;
  metaLine: string;
  dateLine: string;
  /** "Mon, 14 Dec · 6:00 pm" */
  shortDate: string;
  /** "Mon 14 Dec 2026 · 6:00 pm" */
  longDate: string;
  timeLine: string;
  venue: string;
  placeLine: string;
  address: string;
  desc: string;
  priceLabel: string;
  ctaTop: string;
  ctaMain: string;
  ages: string;
  entry: string;
  refunds: string;
  policy: string;
  organiser: Organiser;
  partner?: string;
  saleDate?: string;
  saleAt?: Date;
  spotsLeft?: number;
  deals: EventDeal[];
  tiers: TicketTier[];
};

const PARTNER = 'TixPoint';
const STATE_OF: Record<string, string> = { Newcastle: 'NSW', Sydney: 'NSW', Queanbeyan: 'NSW' };

type Override = Partial<Pick<EventInfo, 'desc' | 'ages' | 'address' | 'kicker' | 'spotsLeft'>> & { endH?: number; endM?: number; organiser?: Partial<Organiser>; saleAt?: Date; city?: string };

/** Copy from the design for the hero events; everything else is derived. */
const OVERRIDES: Record<string, Override> = {
  a: {
    kicker: 'Concert · Ibtidaa Australia Tour 2026',
    desc: 'Albatross bring their sold-out summer tour to the Hamilton Station Hotel for one night only. Expect two hours of anthemic indie rock, support from local favourites Sea Glass, and a few surprises from the new album.',
    address: '135 Beaumont St, Hamilton NSW',
    ages: '18+ (photo ID required)',
    endH: 23,
    organiser: { name: 'Newcastle Live Co.', meta: '24 events · 1.2k followers', bio: 'Independent promoter bringing Australian indie and alt-rock bands to Newcastle’s best small venues since 2016.' },
  },
  c: {
    kicker: 'Concert · Hip-hop',
    desc: 'The Night Owls return to Canberra with songs from their new record, plus support from Velvet Static. Tickets are sold by our partner TixPoint, so you’ll finish your purchase on their site.',
    address: '15 Childers St, Canberra ACT',
    ages: '18+ (photo ID required)',
    endH: 23,
    endM: 30,
    city: 'Canberra',
  },
  d: {
    kicker: 'Community · Free event',
    desc: 'Belconnen’s free community day is back: live local music, kids’ activities, a multicultural food court and stalls from 40+ community groups. Bring the whole family and register so we can plan for numbers.',
    address: '15 Childers St, Canberra ACT',
    endH: 14,
    spotsLeft: 18,
  },
  e14: {
    desc: 'Forty independent brewers and cider makers take over the Capital Brewing yard for one long afternoon. Tasting paddles, food trucks, live bands and a dog-friendly lawn. Tickets go on sale soon and early releases sell out fast.',
    ages: '18+ (photo ID required)',
    endH: 20,
    saleAt: new Date(2026, 11, 7, 10, 0),
  },
};

const BLURB: Record<string, string> = {
  Music: 'An evening of live music with a great sound system, a full bar and plenty of room to dance.',
  Community: 'A friendly, relaxed get-together for locals. Come on your own or bring a friend; everyone is welcome.',
  Food: 'Local vendors, plenty of vegetarian options and live entertainment through the evening.',
  Family: 'Fun for all ages, with activities for kids and space to spread out a picnic rug.',
  Festivals: 'Music, dance, stalls and food from across the community, all in one big celebration.',
  Nightlife: 'A late one in the heart of town. Doors open 30 minutes before the start.',
  Arts: 'A small, hands-on session led by local artists. All materials are included.',
  Sports: 'Open to all levels. Bring water, comfortable clothes and a good attitude.',
};

const DEALS: Record<string, EventDeal[]> = {
  a: [
    { id: 'ev1', big: 'A$10', small: 'off', tag: 'Early bird', title: 'Save A$10 on your order', terms: 'Enter the code at checkout. One use per person.', ends: 'Ends 10 Dec', left: '42 left', code: 'WHA-ALBA10' },
    { id: 'ev2', big: '4 for 3', small: 'Group', tag: 'Bring your crew', title: 'Buy 4 GA tickets, pay for 3', terms: 'All 4 tickets in one order.', ends: 'Ends 13 Dec', code: 'WHA-CREW4' },
  ],
  c: [{ id: 'ev3', big: 'FREE', small: 'Drink', tag: 'App exclusive', title: 'Free drink at the bar', terms: 'Show your TixPoint ticket and this code at the bar.', ends: 'Event night only', left: '200 left', code: 'WHA-OWLS' }],
  e14: [{ id: 'ev4', big: 'A$10', small: 'off', tag: 'Pre-sale', title: 'Save A$10 when tickets go live', terms: 'Claim now, then enter the code at checkout on 7 Dec.', ends: 'First 100 tickets', code: 'WHA-FIRST10' }],
};

const TIERS: Record<string, TicketTier[]> = {
  a: [
    { id: 'vip', name: 'Early bird VIP', note: 'Priority entry, VIP viewing area and a drink on arrival', price: 45, tag: 'Few left' },
    { id: 'ga', name: 'General admission', note: 'Entry to the show, standing', price: 35 },
    { id: 'balcony', name: 'Balcony seats', note: 'Reserved seat upstairs', price: 55, tag: 'Sold out', soldOut: true },
  ],
};

const defaultTiers = (ev: EventItem): TicketTier[] => [
  { id: 'vip', name: 'VIP', note: 'Priority entry and the best spots in the house', price: ev.num + 20, tag: hash(ev.id) % 2 ? 'Few left' : undefined },
  { id: 'ga', name: 'General admission', note: 'Entry to the event', price: ev.num },
];

const titleCase = (s: string) => s.replace(/(^|· )(\S)/g, (_m, p: string, c: string) => p + c.toUpperCase());
export const fmtMoney = (n: number) => `A$${n.toFixed(2)}`;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "Monday, 14 December" */
export const longDay = (d: Date) => `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS_LONG[d.getMonth()]}`;

const saleCopy = (d: Date) => `${WEEKDAYS[d.getDay()].slice(0, 3)}, ${d.getDate()} ${MONTHS[d.getMonth()]} at ${fmtTime(d)}`;

/** Count-down boxes for a pre-sale ("2 days · 16 hrs · 30 mins"). */
export const countdown = (to: Date, from: Date = NOW) => {
  const mins = Math.max(0, Math.round((to.getTime() - from.getTime()) / 60000));
  return [
    { n: String(Math.floor(mins / 1440)), u: 'days' },
    { n: String(Math.floor((mins % 1440) / 60)), u: 'hrs' },
    { n: String(mins % 60), u: 'mins' },
  ];
};

const cache = new Map<string, EventInfo>();

/** Build (and memoise) the detail copy for an event. */
export function eventInfo(ev: EventItem): EventInfo {
  const hit = cache.get(ev.id);
  if (hit) return hit;
  const o = OVERRIDES[ev.id] ?? {};
  const [venue, sub = ''] = ev.place.split(', ');
  const dist = km(CANBERRA, ev);
  const local = dist < 40;
  const city = o.city ?? (local ? (sub === 'Queanbeyan' ? 'Queanbeyan' : 'Canberra') : sub);
  const state = STATE_OF[city] ?? 'ACT';
  const start = ev.start;
  const end = new Date(start);
  end.setHours(o.endH ?? start.getHours() + 3, o.endM ?? (o.endH ? 0 : start.getMinutes()));
  const mode = ev.ticketing;
  const tiers = TIERS[ev.id] ?? defaultTiers(ev);
  const from = Math.min(...tiers.filter((t) => !t.soldOut).map((t) => t.price));
  const saleAt = o.saleAt;
  const dow = WEEKDAYS[start.getDay()];
  const dayMon = `${start.getDate()} ${MONTHS[start.getMonth()]}`;

  const info: EventInfo = {
    ev,
    mode,
    kicker: o.kicker ?? ev.type,
    metaLine: `${titleCase((o.kicker ?? ev.type).split(' · ')[0].toLowerCase())} · ${city}`,
    dateLine: `${dow}, ${dayMon} ${start.getFullYear()}`,
    shortDate: `${dow.slice(0, 3)}, ${dayMon} · ${fmtTime(start)}`,
    longDate: `${dow.slice(0, 3)} ${dayMon} ${start.getFullYear()} · ${fmtTime(start)}`,
    timeLine: `${fmtTime(start)} – ${fmtTime(end)}`,
    venue,
    placeLine: `${city} ${state}${local ? '' : ` · ${Math.round(dist)} km away`}`,
    address: o.address ?? `${venue}, ${sub || city} ${state}`,
    desc: o.desc ?? `${ev.title} at ${venue}. ${BLURB[ev.group] ?? ''}`.trim(),
    priceLabel: mode === 'external' ? `Set by ${PARTNER}` : mode === 'registration' ? 'Free' : `From A$${from}`,
    ctaTop: mode === 'external' ? 'Tickets sold by' : mode === 'registration' ? 'Free · registration required' : mode === 'presale' && saleAt ? `On sale ${saleCopy(saleAt).replace(' at ', ' · ')}` : ev.id === 'a' ? 'Early bird on sale' : 'Tickets on sale',
    ctaMain: mode === 'external' ? PARTNER : mode === 'registration' ? 'Free' : `From A$${from}`,
    ages: o.ages ?? (ev.group === 'Nightlife' ? '18+ (photo ID required)' : 'All ages'),
    entry: mode === 'external' ? 'Partner e-ticket' : mode === 'registration' ? 'Free registration · QR at the door' : 'Mobile ticket · QR in Activity',
    refunds: mode === 'external' ? `Set by ${PARTNER}` : mode === 'registration' ? 'Cancel your spot anytime' : 'Full refund up to 7 days before',
    policy:
      mode === 'external'
        ? `Refunds are set by ${PARTNER}.`
        : mode === 'registration'
          ? 'Free event. You can cancel your spot anytime before it starts.'
          : 'Full refund up to 7 days before the event. No refunds after that unless the event is cancelled or rescheduled.',
    organiser: {
      name: venue,
      meta: `${4 + (hash(ev.id) % 30)} events · ${(0.3 + (hash(ev.id) % 20) / 10).toFixed(1)}k followers`,
      bio: `${venue} hosts ${ev.group.toLowerCase()} events in ${city} all year round.`,
      phone: '0412 345 678',
      email: 'hello@business.com.au',
      ...o.organiser,
    },
    partner: mode === 'external' ? PARTNER : undefined,
    saleDate: saleAt ? saleCopy(saleAt) : undefined,
    saleAt,
    spotsLeft: mode === 'registration' ? (o.spotsLeft ?? 12 + (hash(ev.id) % 60)) : undefined,
    deals: DEALS[ev.id] ?? [],
    tiers,
  };
  cache.set(ev.id, info);
  return info;
}

/** Other events to show under "More from this organiser". */
export const moreLike = (ev: EventItem, n = 2) => events.filter((e) => e.id !== ev.id && e.group === ev.group).slice(0, n);

/** Every deal across events (used to look up a claimed code). */
export const allEventDeals = () => Object.values(DEALS).flat();

/** "2 × Early bird VIP, 1 × General admission" style summary of a cart. */
export function cartLines(info: EventInfo, qty: Record<string, number>) {
  return info.tiers
    .filter((t) => (qty[t.id] ?? 0) > 0)
    .map((t) => ({ id: t.id, n: qty[t.id], name: t.name, each: t.price, amt: t.price * qty[t.id] }));
}

export const BOOKING_FEE = 1.95;
export const MAX_TICKETS = 10;
export const HOLD_MS = 10 * 60 * 1000;
/** When tickets held from now are released (epoch ms). */
export const holdDeadline = () => Date.now() + HOLD_MS;

export const ticketCount = (qty: Record<string, number>) => Object.values(qty).reduce((a, n) => a + n, 0);
export const ticketsLabel = (n: number) => plural(n, 'ticket');
export const peopleLabel = (n: number) => (n === 1 ? '1 person' : `${n} people`);
