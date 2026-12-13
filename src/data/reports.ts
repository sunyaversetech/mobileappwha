import type { Report, ReportRangeKey } from '@/api/services/biz';
import type { IconName } from '@/theme';

export const REPORT_RANGES = ['Today', '7 days', '30 days', 'This year'] as const;
export type ReportRange = (typeof REPORT_RANGES)[number];

/** The server's name for each range: hourly bars today, days, weeks, months. */
export const RANGE_KEY: Record<ReportRange, ReportRangeKey> = { Today: 'today', '7 days': '7d', '30 days': '30d', 'This year': 'year' };

/** Tabs before the server has answered (it sends the business's own). */
export const reportTabs = (listed: boolean) => (listed ? ['Overview', 'Page', 'Deals', 'Reviews'] : ['Overview', 'Sales', 'Bookings', 'Team', 'Deals', 'Reviews', 'Page']);

export const REPORT_ICONS: Record<string, IconName> = { Sales: 'cash', Bookings: 'calendar', Team: 'users', Deals: 'tag', Reviews: 'star', Page: 'eye' };

/** "▲ 12% vs previous", or nothing to compare with. */
export const kpiDelta = (k: Report['kpis'][number]) => (k.delta_pct == null ? 'No earlier figures' : `${k.delta_pct >= 0 ? '▲' : '▼'} ${Math.abs(k.delta_pct)}% vs previous`);

const cell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
const row = (...vs: string[]) => vs.map(cell).join(',');

/** The report as CSV text, for sharing: figures, the chart's bars, then each list. */
export function reportCsv(r: Report, business: string, range: ReportRange) {
  return [
    row(`${business} · ${r.tab}`, `${range} (${r.from} to ${r.to})`),
    '',
    row('Figure', 'Value', 'Change'),
    ...r.kpis.map((k) => row(k.label, k.text, k.delta_pct == null ? '' : `${k.delta_pct}%`)),
    '',
    row(r.chart.title, r.chart.total),
    ...r.chart.bars.map((b) => row(b.full, b.text)),
    ...r.lists.flatMap((l) => ['', row(l.title, l.note), ...l.rows.map((x) => row(x.k, x.sub, x.v))]),
  ].join('\n');
}
