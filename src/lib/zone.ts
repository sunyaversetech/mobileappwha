/** Australian IANA time zone for a point, as the backend works it out (null outside Australia). */
export function auTimeZone(lat?: number | null, lng?: number | null): string | null {
  if (lat == null || lng == null || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat > -9 || lat < -44.5 || lng < 112 || lng > 154.5) return null;
  if (lng < 129) return 'Australia/Perth';
  if (lng < 138) return lat > -26 ? 'Australia/Darwin' : 'Australia/Adelaide';
  if (lng < 141) return lat > -26 ? 'Australia/Brisbane' : 'Australia/Adelaide';
  // The QLD/NSW border runs from 29°S at 141°E to about 28.2°S at the coast.
  const border = -29 + ((lng - 141) * 0.83) / 12.5;
  return lat > border ? 'Australia/Brisbane' : 'Australia/Sydney';
}

export const DEFAULT_ZONE = 'Australia/Sydney';

type Parts = { year: number; month: number; day: number; hour: number; minute: number; weekday: number };
const WD: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
const fmts = new Map<string, Intl.DateTimeFormat>();

/** Calendar parts of an instant in a time zone (weekday 0 = Sunday). */
export function zoned(at: Date, tz: string): Parts {
  let f = fmts.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short' });
    fmts.set(tz, f);
  }
  const p: Record<string, string> = {};
  for (const x of f.formatToParts(at)) if (x.type !== 'literal') p[x.type] = x.value;
  return { year: +p.year, month: +p.month, day: +p.day, hour: +p.hour % 24, minute: +p.minute, weekday: WD[p.weekday] ?? 0 };
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "YYYY-MM-DD" for a local calendar date. */
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Local calendar date for "YYYY-MM-DD". */
export const fromYmd = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** "9:30 am" from 24-hour parts. */
export const clock = (hour: number, minute: number) => `${hour % 12 || 12}:${pad(minute)} ${hour < 12 ? 'am' : 'pm'}`;

/** "9:30 am" for an instant, read in a time zone. */
export function clockIn(iso: string | Date, tz: string) {
  const p = zoned(typeof iso === 'string' ? new Date(iso) : iso, tz);
  return clock(p.hour, p.minute);
}

/** "YYYY-MM-DD" a number of days after a "YYYY-MM-DD". */
export const addDaysYmd = (s: string, n: number) => {
  const d = fromYmd(s);
  return ymd(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
};

/** The instant a business-local date and wall-clock time fall on, in a time zone. */
export function atZone(date: string, hour: number, minute: number, tz: string): Date {
  const [y, m, d] = date.split('-').map(Number);
  const want = Date.UTC(y, m - 1, d, hour, minute);
  let t = want;
  // Two passes settle the zone's offset, even across a daylight-saving change.
  for (let i = 0; i < 2; i++) {
    const p = zoned(new Date(t), tz);
    t += want - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
  }
  return new Date(t);
}

/** "YYYY-MM-DD" for an instant, read in a time zone. */
export function ymdIn(at: Date, tz: string) {
  const p = zoned(at, tz);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}
