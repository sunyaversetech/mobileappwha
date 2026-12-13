import type { IconName } from '@/theme';

export const REPORT_RANGES = ['Today', '7 days', '30 days', 'This year'] as const;
export type ReportRange = (typeof REPORT_RANGES)[number];

export const reportTabs = (listed: boolean) => (listed ? ['Overview', 'Page', 'Deals', 'Reviews'] : ['Overview', 'Sales', 'Bookings', 'Team', 'Deals', 'Reviews', 'Page']);

export const REPORT_ICONS: Record<string, IconName> = { Sales: 'cash', Bookings: 'calendar', Team: 'users', Deals: 'tag', Reviews: 'star', Page: 'eye' };

/** Multiplier from the 7-day baseline to each range. */
const SCALE: Record<ReportRange, number> = { Today: 1 / 7, '7 days': 1, '30 days': 4.3, 'This year': 48 };

const SHORT: Record<ReportRange, string[]> = {
  Today: ['9a', '10', '11', '12p', '1', '2', '3', '4', '5'],
  '7 days': ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  '30 days': ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4', 'Wk 5'],
  'This year': ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'],
};
const FULL: Record<ReportRange, string[]> = {
  Today: ['9 am', '10 am', '11 am', '12 pm', '1 pm', '2 pm', '3 pm', '4 pm', '5 pm'],
  '7 days': ['Mon 30 Nov', 'Tue 1 Dec', 'Wed 2 Dec', 'Thu 3 Dec', 'Fri 4 Dec', 'Sat 5 Dec', 'Sun 6 Dec'],
  '30 days': ['Week of 2 Nov', 'Week of 9 Nov', 'Week of 16 Nov', 'Week of 23 Nov', 'Week of 30 Nov'],
  'This year': ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
/** Last week's real shape; other ranges use a stable pseudo-random spread. */
const WEEK_SHAPE = [0, 0.11, 0.15, 0.2, 0.18, 0.25, 0.11];

const hash = (str: string) => {
  let x = 7;
  for (const ch of str) x = (x * 31 + ch.charCodeAt(0)) % 10007;
  return x;
};
const num = (v: number) => Math.round(v).toLocaleString('en-AU');
const money = (v: number) => `A$${Math.round(v).toLocaleString('en-AU')}`;
const pct = (v: number) => `${Math.round(v)}%`;

export type Kpi = { label: string; value: string; delta: string; up: boolean };
export type ReportRow = { k: string; sub: string; v: string; pct: number };
export type ReportList = { title: string; note: string; rows: ReportRow[] };
export type ReportChart = { title: string; total: string; bars: { label: string; full: string; value: number; text: string }[] };

const K = (label: string, value: string, d: number): Kpi => ({ label, value, delta: `${d >= 0 ? '▲' : '▼'} ${Math.abs(d)}% vs previous`, up: d >= 0 });
const L = (title: string, note: string, rows: [string, string, string, number][]): ReportList => {
  const m = Math.max(...rows.map((r) => r[3]), 1);
  return { title, note, rows: rows.map(([k, sub, v, w]) => ({ k, sub, v, pct: Math.max(3, Math.round((w / m) * 100)) })) };
};

/** Numbers, chart and breakdown lists for one report tab and date range. */
export function buildReport(listed: boolean, tab: string, range: ReportRange) {
  const F = SCALE[range];
  const n = (v: number) => num(v * F);
  const unit = (u: string) => (v: number) => `${num(v)} ${u}`;
  const charts: Record<string, [string, number, (v: number) => string]> = {
    Overview: listed ? ['Page views', 486, unit('views')] : ['Sales', 1240, money],
    Sales: ['Sales', 1240, money],
    Bookings: ['Bookings', 28, unit('bookings')],
    Team: ['Team bookings', 28, unit('bookings')],
    Deals: ['Deals redeemed', 10, unit('redeemed')],
    Reviews: ['New reviews', 9, unit('reviews')],
    Page: ['Page views', listed ? 486 : 1320, unit('views')],
  };
  const [title, base, fmt] = charts[tab] ?? charts.Overview;
  const raw = SHORT[range].map((_, i) => (range === '7 days' ? WEEK_SHAPE[i] : 0.4 + (hash(tab + range + i) % 60) / 100));
  const sum = raw.reduce((a, b) => a + b, 0) || 1;
  const total = base * F;
  const chart: ReportChart = {
    title: `${title} · ${range.toLowerCase()}`,
    total: `Total ${fmt(total)}`,
    bars: raw.map((r, i) => {
      const value = (total * r) / sum;
      return { label: SHORT[range][i], full: FULL[range][i], value, text: fmt(value) };
    }),
  };

  const kpis: Record<string, Kpi[]> = {
    Overview: listed
      ? [K('Page views', n(486), 18), K('Website taps', n(74), 9), K('Calls', n(21), 0), K('Deals redeemed', n(12), 20)]
      : [K('Sales', money(1240 * F), 12), K('Bookings', n(28), 17), K('New clients', n(6), 20), K('Avg rating', '4.6 ★', 2)],
    Sales: [K('Total sales', money(1240 * F), 12), K('After WHA fees', money(1178 * F), 12), K('Avg booking', 'A$44.30', 3), K('Refunds', money(40 * F), -5)],
    Bookings: [K('Bookings', n(28), 17), K('Completed', n(24), 14), K('Cancelled', n(3), -10), K('No-shows', n(1), -50)],
    Team: [K('Rostered hours', n(106), 4), K('Booked hours', n(81), 9), K('Utilisation', '76%', 5), K('Tips', money(64 * F), 11)],
    Deals: [K('Claimed', n(162 / 4.3), 22), K('Redeemed', n(10), 15), K('Sales from deals', money((1580 / 4.3) * F), 18), K('Discount given', money((310 / 4.3) * F), 18)],
    Reviews: [K('Average', listed ? '4.8 ★' : '4.6 ★', 2), K('New reviews', n(9), 12), K('Replied', '89%', 6), K('5-star share', '72%', 3)],
    Page: [K('Page views', n(listed ? 486 : 1320), 18), K('Saves', n(57), 9), K(listed ? 'Website taps' : 'Book taps', n(listed ? 74 : 96), 9), K('Calls', n(21), 0)],
  };

  const sources = L('Where views came from', '', [
    ['Explore feed', '', pct(46), 46],
    ['Ask WHA', '', pct(22), 22],
    ['Deals', '', pct(18), 18],
    ['Search', '', pct(14), 14],
  ]);
  const lists: Record<string, ReportList[]> = {
    Overview: listed
      ? [sources]
      : [
          L('Top services', 'by sales', [
            ['Skin fade', `${n(12)} booked`, money(600 * F), 600],
            ['Men’s haircut', `${n(8)} booked`, money(320 * F), 320],
            ['Haircut + beard', `${n(4)} booked`, money(260 * F), 260],
            ['Kids cut', `${n(2)} booked`, money(60 * F), 60],
          ]),
        ],
    Sales: [
      L('Sales by type', '', [
        ['Services', '', money(1015 * F), 1015],
        ['Event tickets', '', money(135 * F), 135],
        ['Add-ons', '', money(90 * F), 90],
      ]),
      L('How customers paid', '', [
        ['Card in app', '', pct(71), 71],
        ['Apple Pay / Google Pay', '', pct(22), 22],
        ['WHA points', '', pct(7), 7],
      ]),
    ],
    Bookings: [
      L('Busiest times', 'share of bookings', [
        ['Before 11 am', '', pct(21), 21],
        ['11 am – 2 pm', '', pct(33), 33],
        ['2 – 5 pm', '', pct(30), 30],
        ['After 5 pm', '', pct(16), 16],
      ]),
      L('How they booked', '', [
        ['WHA app', '', pct(82), 82],
        ['Walk-in (added by team)', '', pct(12), 12],
        ['Phone', '', pct(6), 6],
      ]),
    ],
    Team: [
      L('Sales by team member', '', [
        ['Marco Rossi', `${n(11)} bookings · 81%`, money(520 * F), 520],
        ['Jay Tran', `${n(10)} bookings · 78%`, money(470 * F), 470],
        ['Ali Khan', `${n(7)} bookings · 68%`, money(250 * F), 250],
      ]),
      L('Ratings by team member', '', [
        ['Jay Tran', '', '4.8 ★', 48],
        ['Marco Rossi', '', '4.6 ★', 46],
        ['Ali Khan', '', '4.5 ★', 45],
      ]),
    ],
    Deals: [
      L(
        'Redeemed by deal',
        '',
        listed
          ? [['15% off a 60-min massage', '41 claimed', '12', 12]]
          : [
              ['20% off your first cut', '86 claimed', '31', 31],
              ['Your 5th cut is on us', '52 claimed', '4', 4],
              ['A$10 off before 11 am', '24 claimed', '9', 9],
            ],
      ),
      L('New clients from deals', '', [
        ['First-time clients', '', pct(64), 64],
        ['Returning clients', '', pct(36), 36],
      ]),
    ],
    Reviews: [
      L('Rating breakdown', listed ? '186 reviews' : '213 reviews', [
        ['5 stars', '', '72%', 72],
        ['4 stars', '', '18%', 18],
        ['3 stars', '', '6%', 6],
        ['2 stars', '', '2%', 2],
        ['1 star', '', '2%', 2],
      ]),
      L('What people mention', '', [
        ['Friendly staff', '', '48', 48],
        ['On time', '', '31', 31],
        ['Clean fades', '', '27', 27],
        ['Wait times', '', '6', 6],
      ]),
    ],
    Page: [
      sources,
      L('What people did', '', [
        ['Viewed services', '', pct(58), 58],
        ['Saved', '', pct(14), 14],
        [listed ? 'Tapped website' : 'Started a booking', '', pct(21), 21],
        ['Called', '', pct(7), 7],
      ]),
    ],
  };

  return { chart, kpis: kpis[tab] ?? kpis.Overview, lists: lists[tab] ?? lists.Overview };
}
