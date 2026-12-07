import type { IconName } from '@/theme';

/** Narrowing a follow-up applies to the previous answer's results. */
export type AskFilter = 'free' | 'deal' | 'near' | 'cheap';

/** How a catalog item reads in an Ask WHA answer (title and image come from the catalog). */
export type AskListing = { kind: string; line1: string; line2: string; price: number; km: number; free?: boolean; deal?: boolean };

/** One canned answer: what it understood, the search steps, picks with a reason each, a summary and follow-ups. */
export type AskScenario = {
  re?: RegExp;
  parse: string;
  search: string;
  check: string;
  ids: [id: string, why: string][];
  sum: string;
  follow: string[];
};

export type AskTurn = { id: number; q: string; sc: AskScenario; filter: AskFilter | null; step: number };

/** Suburb the answers are tuned to. */
export const ASK_AREA = 'Kaleen';
/** Steps shown while an answer is worked out; the answer appears after the last. */
export const ASK_STEPS = 4;
/** What the voice demo "hears" when the device has no speech recogniser. */
export const ASK_VOICE_DEMO = 'something fun for kids this weekend';

export const ASK_LISTINGS: Record<string, AskListing> = {
  e9: { kind: 'Event · Music', line1: 'Sun 6 Dec, 3:00 pm · Glebe Park, Civic', line2: 'Free · registration', free: true, price: 0, km: 9 },
  e10: { kind: 'Event · Arts', line1: 'Sat 5 Dec, 10:00 am · Manuka', line2: 'A$65 · 8 spots left', price: 65, km: 14 },
  e17: { kind: 'Event · Fitness', line1: 'Sat 5 Dec, 6:30 am · Weston Park, Yarralumla', line2: 'A$15', price: 15, km: 12 },
  e5: { kind: 'Event · Food', line1: 'Tonight, 5:00 pm · Kingston Foreshore', line2: 'Free entry', free: true, price: 0, km: 13 },
  e13: { kind: 'Event · Nightlife', line1: 'Sat 5 Dec, 9:00 pm · Skyline Rooftop, Braddon', line2: 'External · from A$20', price: 20, km: 8 },
  e8: { kind: 'Event · Comedy', line1: 'Thu 10 Dec, 8:00 pm · The Laugh Room, Civic', line2: 'External · from A$25', price: 25, km: 9 },
  e7: { kind: 'Event · Festival', line1: 'Sat 12 Dec, 11:00 am · EPIC, Mitchell', line2: 'A$10', price: 10, km: 3 },
  s14: { kind: 'Service · Lessons', line1: 'Kids swimming classes · Tuggeranong', line2: '★ 4.7 · From A$22', price: 22, km: 23, deal: true },
  s15: { kind: 'Service · Photographer', line1: 'Comes to you · Canberra', line2: '★ 4.9 · From A$180', price: 180, km: 6, deal: true },
  s5: { kind: 'Service · Barber', line1: 'Belconnen · 4 km away', line2: '★ 4.6 · Skin fade A$50', price: 50, km: 4, deal: true },
  s9: { kind: 'Service · Massage', line1: 'Kingston · listing only', line2: '★ 4.4 · From A$90', price: 90, km: 13, deal: true },
  s1: { kind: 'Service · Pujari', line1: 'Comes to you · Canberra', line2: '★ 4.9 · From A$151', price: 151, km: 6, deal: true },
  s8: { kind: 'Service · Mehndi', line1: 'Comes to you · Canberra', line2: '★ 4.9 · From A$60', price: 60, km: 7 },
  s16: { kind: 'Service · Catering', line1: 'Mitchell · listing only', line2: 'From A$25 pp', price: 25, km: 3 },
  s3: { kind: 'Service · Cleaning', line1: 'Comes to you · Belconnen', line2: '★ 4.8 · From A$120', price: 120, km: 4, deal: true },
  s19: { kind: 'Service · Gardening', line1: 'Comes to you · Gungahlin', line2: 'From A$60', price: 60, km: 8 },
  s20: { kind: 'Service · Car care', line1: 'Comes to you · Queanbeyan', line2: 'From A$99', price: 99, km: 21 },
};

export const ASK_SCENARIOS: AskScenario[] = [
  {
    re: /photo|portrait|headshot|wedding|graduation/i,
    parse: 'photographer · comes to you · Canberra',
    search: `Searching photographers near ${ASK_AREA}`,
    check: 'Checking portfolios, reviews and deals',
    ids: [['s15', 'Rated 4.9 from 52 reviews. Family sessions from A$250, headshots A$180, and 15% off your first session with WHA-LUMEN15.']],
    sum: 'Lumen Photography is the best match. They come to you, the portfolio covers families, events and weddings, and there’s an app-only deal.',
    follow: ['Available this Saturday', 'Under A$200', 'With deals'],
  },
  {
    re: /kid|family|child|weekend/i,
    parse: `kids · this weekend (5–6 Dec) · near ${ASK_AREA}`,
    search: 'Searching family events and kids activities',
    check: 'Checking dates, ages and prices',
    ids: [
      ['e9', 'Free, outdoors and relaxed. Bring a picnic and the kids can run around on the grass.'],
      ['e10', 'Beginner-friendly, ages 8+ welcome with an adult. Sat morning.'],
      ['s14', 'Saturday kids classes from A$22, and a free first lesson deal right now.'],
      ['e17', 'Early start, easy pace. Good if the kids are up at sunrise anyway.'],
    ],
    sum: 'Here are 4 good options for this weekend near you. Two are free.',
    follow: ['Only free ones', 'Indoors in case it rains', 'Closest first'],
  },
  {
    re: /barber|hair|fade|cut/i,
    parse: `barber · open Saturday · near ${ASK_AREA}`,
    search: 'Searching barbers within 10 km',
    check: 'Checking Saturday hours and deals',
    ids: [['s5', 'Open Sat 8am–4pm, 4 km away. Skin fade A$50 and 20% off your first cut with WHA-FADE20.']],
    sum: 'Fade Theory Barbers is the best match. It’s open Saturday morning and has a first-visit deal.',
    follow: ['Show times on Saturday', 'Anything open Sunday?', 'With deals'],
  },
  {
    re: /music|live|gig|jazz|tonight|night|date/i,
    parse: 'live music or nights out · soon · under A$30',
    search: 'Searching music and nightlife events',
    check: 'Checking prices and start times',
    ids: [
      ['e5', 'Tonight from 5 pm. Free entry, food trucks and live acoustic sets.'],
      ['e9', 'Sunday afternoon jazz, free. Great low-key option.'],
      ['e13', 'Saturday 9 pm rooftop DJs, tickets from A$20 via partner.'],
      ['e8', 'Thursday comedy if you want a laugh, A$25.'],
    ],
    sum: 'Found 4 things under A$30 in the next week. One is on tonight.',
    follow: ['Only tonight', 'Only free ones', 'Bigger concerts'],
  },
  {
    re: /puja|pujari|griha|diwali|henna|mehndi|indian/i,
    parse: 'puja and celebration services · Canberra',
    search: 'Searching pujaris and celebration services',
    check: 'Checking ratings and who comes to you',
    ids: [
      ['s1', 'Rated 4.9 from 128 reviews. Comes to your home, Griha Pravesh from A$251.'],
      ['s8', 'Bridal and festival henna, comes to you. Popular for Diwali.'],
      ['s16', 'Indian catering for events, books on their website.'],
      ['e7', 'Diwali Mela on Sat 12 Dec in Mitchell, A$10.'],
    ],
    sum: 'For a Griha Pravesh, SSA PUJARI is the top pick. I added henna, catering and a Diwali event in case they help.',
    follow: ['Only pujaris', 'Available next weekend', 'With deals'],
  },
  {
    re: /clean|home|garden|house|car/i,
    parse: 'home services · next week · comes to you',
    search: 'Searching services that come to your address',
    check: 'Checking availability and reviews',
    ids: [
      ['s3', 'Rated 4.8, solo cleaner in Belconnen. 20% off your first clean.'],
      ['s19', 'Mowing and tidy-ups, comes to you.'],
      ['s20', 'Mobile car detailing at your place.'],
    ],
    sum: `These 3 come to your place in ${ASK_AREA}. Sparkle & Shine has the best reviews.`,
    follow: ['Only cleaning', 'Available Monday', 'Cheapest first'],
  },
  {
    re: /massage|relax|spa|wellness/i,
    parse: `massage · relaxing · near ${ASK_AREA}`,
    search: 'Searching wellness services',
    check: 'Checking reviews and deals',
    ids: [['s9', '15% off a 60-min remedial massage with WHA-KRM15. Books on their own website.']],
    sum: 'Kingston Remedial Massage is the best match and has an app-only deal.',
    follow: ['Open Sunday', 'Under A$100'],
  },
];

export const ASK_FALLBACK: AskScenario = {
  parse: `things to do · this weekend · near ${ASK_AREA}`,
  search: 'Searching events and services near you',
  check: 'Ranking by distance and date',
  ids: [
    ['e5', 'Tonight from 5 pm, free entry.'],
    ['e9', 'Free jazz on Sunday afternoon.'],
    ['e10', 'Saturday morning art workshop for beginners.'],
  ],
  sum: 'I couldn’t find an exact match, so here’s what’s popular near you this weekend.',
  follow: ['Something for kids', 'Live music', 'Home services'],
};

/** Starter chips: short label, the question it asks, and its icon. */
export const ASK_IDEAS: { label: string; q: string; icon: IconName }[] = [
  { label: 'Kids this weekend', q: 'Something fun for kids this weekend', icon: 'user' },
  { label: 'Live music tonight', q: 'Live music tonight under $30', icon: 'music' },
  { label: 'Barber on Saturday', q: 'Barber open Saturday near me', icon: 'scissors' },
  { label: 'Pujari', q: 'Pujari for a Griha Pravesh', icon: 'flame' },
];

export const ASK_RECENT = ['Pujari for a Griha Pravesh', 'House cleaning next week', 'Free things this Sunday'];

const FILTER_LABEL: Record<AskFilter, string> = { free: 'free only', deal: 'with deals', near: 'closest first', cheap: 'cheapest first' };

/** Append a question to the thread: match a scenario, or narrow the previous answer for a follow-up. */
export function addTurn(turns: AskTurn[], raw: string): AskTurn[] {
  const q = raw.trim();
  if (!q) return turns;
  const prev = turns[turns.length - 1];
  let sc = ASK_SCENARIOS.find((x) => x.re?.test(q));
  const filter: AskFilter | null = /free/i.test(q) ? 'free' : /deal/i.test(q) ? 'deal' : /closest/i.test(q) ? 'near' : /cheap|under/i.test(q) && prev ? 'cheap' : null;
  if (!sc && prev && (filter || /only|indoor|open|show|available|more/i.test(q))) sc = prev.sc;
  return [...turns, { id: (prev?.id ?? 0) + 1, q, sc: sc ?? ASK_FALLBACK, filter, step: 0 }];
}

/** What a turn shows: progress lines, the picks in order and the summary. */
export function turnView(t: AskTurn) {
  let ids = t.sc.ids.slice();
  if (t.filter === 'free') ids = ids.filter(([id]) => ASK_LISTINGS[id]?.free);
  if (t.filter === 'deal') ids = ids.filter(([id]) => ASK_LISTINGS[id]?.deal);
  if (t.filter === 'near') ids.sort((a, b) => ASK_LISTINGS[a[0]].km - ASK_LISTINGS[b[0]].km);
  if (t.filter === 'cheap') ids.sort((a, b) => ASK_LISTINGS[a[0]].price - ASK_LISTINGS[b[0]].price);
  const lines = [
    `Understood: ${t.sc.parse}${t.filter ? ` · ${FILTER_LABEL[t.filter]}` : ''}`,
    t.sc.search,
    t.sc.check,
    `Picked ${ids.length} ${ids.length === 1 ? 'match' : 'matches'}`,
  ];
  const summary =
    t.filter === 'free'
      ? ids.length
        ? `Here are the free ones (${ids.length}).`
        : 'None of these are free. Want me to look wider?'
      : t.filter === 'deal'
        ? ids.length
          ? `${ids.length} of these have app deals right now.`
          : 'No deals on these yet.'
        : t.filter === 'near'
          ? `Sorted closest to ${ASK_AREA} first.`
          : t.filter === 'cheap'
            ? 'Sorted cheapest first.'
            : t.sc.sum;
  return { lines: lines.slice(0, Math.min(t.step + 1, ASK_STEPS)), done: t.step >= ASK_STEPS, ids, summary };
}
