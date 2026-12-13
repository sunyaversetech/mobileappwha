import type { ApiService } from '@/api/services/businesses';
import type { DaySchedule, Employee, Member, MemberRole, ShiftOverride, ShiftTimes, Weekday } from '@/api/services/team';
import type { Invite } from '@/api/services/invites';
import { palette } from '@/theme';

/** One working day: start and end hour, or a split shift (start, break, back, finish). Hours are decimal 24h. */
export type Shift = null | [number, number] | [number, number, number, number];
export type TeamRole = 'Owner' | 'Admin' | 'Staff';
/** Access as the member sheet offers it; a bookable profile can have none. */
export type Access = TeamRole | 'No access';

/**
 * One person on the Team screen: their access (a membership or an open
 * invite) and their bookable profile (services and hours), either of which can
 * be missing.
 */
export type TeamRow = {
  key: string;
  member: Member | null;
  employee: Employee | null;
  name: string;
  email: string;
  title: string;
  role: Access;
  invited: boolean;
  expired: boolean;
  you: boolean;
  /** Names of the services they do. */
  svcs: string[];
  /** Customers can pick them in the app. */
  book: boolean;
  bg: string;
  /** Usual week, Monday first. */
  pat: Shift[];
};

/** A week with no shifts (owners, new invites). */
export const NO_SHIFTS: Shift[] = [null, null, null, null, null, null, null];

const AVATAR_BG = [palette.blue100, palette.amber100, palette.green50, palette.violet50];
/** Background for people who haven't accepted yet. */
export const INVITED_BG = palette.amber50;

export const WEEKDAYS: Weekday[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

/** "09:30" or "9:30 AM" → 9.5. */
export function toHour(t: string): number | null {
  const m = /(\d{1,2}):(\d{2})\s*(AM|PM)?/i.exec(t);
  if (!m) return null;
  let h = Number(m[1]);
  if (m[3]) h = (h % 12) + (m[3].toUpperCase() === 'PM' ? 12 : 0);
  return h + Number(m[2]) / 60;
}

/** 9.5 → "09:30". */
export const fromHour = (h: number) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;

/** A day's shifts as the roster draws them (first shift, or a split of the first two). */
export function toShift(day: { is_working?: boolean; is_day_off?: boolean; shifts?: ShiftTimes } | undefined): Shift {
  if (!day || day.is_working === false || day.is_day_off) return null;
  const hrs = (day.shifts ?? []).map((s) => [toHour(s.start), toHour(s.end)] as const).filter((x): x is [number, number] => x[0] != null && x[1] != null && x[1] > x[0]);
  if (!hrs.length) return null;
  return hrs.length > 1 ? [hrs[0][0], hrs[0][1], hrs[1][0], hrs[1][1]] : [hrs[0][0], hrs[0][1]];
}

export const fromShift = (sh: Shift): ShiftTimes =>
  !sh ? [] : sh.length === 4 ? [{ start: fromHour(sh[0]), end: fromHour(sh[1]) }, { start: fromHour(sh[2]), end: fromHour(sh[3]) }] : [{ start: fromHour(sh[0]), end: fromHour(sh[1]) }];

/** The usual week from a profile's schedule, Monday first. */
export const weekPattern = (e: Employee | null): Shift[] => (e ? WEEKDAYS.map((d) => toShift(e.availability_schedule?.find((s) => s.day_of_week === d))) : NO_SHIFTS);

/** The schedule with one weekday changed (every weekday is sent). */
export const withDay = (e: Employee, day: number, sh: Shift): DaySchedule[] =>
  WEEKDAYS.map((d, i) => {
    if (i === day) return { day_of_week: d, is_working: !!sh, shifts: fromShift(sh) };
    const cur = e.availability_schedule?.find((s) => s.day_of_week === d);
    return { day_of_week: d, is_working: cur?.is_working ?? false, shifts: cur?.shifts ?? [] };
  });

/** The shift for a date: that date's change if there is one, else the usual week. */
export const shiftOn = (row: TeamRow, day: number, date: string, overrides: Map<string, ShiftOverride>): Shift => {
  const o = row.employee ? overrides.get(`${row.employee._id}|${date}`) : undefined;
  return o ? toShift(o) : row.pat[day];
};

export const ROLE_OF: Record<MemberRole, TeamRole> = { owner: 'Owner', admin: 'Admin', staff: 'Staff' };

const assigned = (s: ApiService) => (s.assigned_employees ?? []).map((e) => (typeof e === 'string' ? e : e._id));
/** Who does a service, by profile id. */
export const serviceTeam = assigned;

/** Members (owners, admins, staff, then invites) joined to their profiles, then profiles without app access. */
export function teamRows(members: Member[], employees: Employee[], services: ApiService[]): TeamRow[] {
  const svcsOf = (e: Employee | null) => (e ? services.filter((s) => assigned(s).includes(e._id)).map((s) => s.name) : []);
  const byId = new Map(employees.map((e) => [e._id, e]));
  const linked = new Set(members.map((m) => m.employee_id).filter(Boolean));
  const rows: TeamRow[] = members.map((m, i) => {
    const e = (m.employee_id && byId.get(m.employee_id)) || null;
    const invited = m.status === 'invited';
    return {
      key: m.id,
      member: m,
      employee: e,
      name: m.name || e?.full_name || m.email || 'Invited',
      email: m.email ?? e?.email ?? '',
      title: e?.job_title ?? '',
      role: ROLE_OF[m.role],
      invited,
      expired: m.expired,
      you: m.is_you,
      svcs: svcsOf(e),
      book: !!e?.is_active,
      bg: invited ? INVITED_BG : AVATAR_BG[i % AVATAR_BG.length],
      pat: weekPattern(e),
    };
  });
  for (const e of employees) {
    if (linked.has(e._id)) continue;
    rows.push({
      key: e._id,
      member: null,
      employee: e,
      name: [e.full_name, e.last_name].filter(Boolean).join(' '),
      email: e.email ?? '',
      title: e.job_title ?? '',
      role: 'No access',
      invited: false,
      expired: false,
      you: false,
      svcs: svcsOf(e),
      book: e.is_active,
      bg: AVATAR_BG[rows.length % AVATAR_BG.length],
      pat: weekPattern(e),
    });
  }
  return rows;
}

/** Monday on or before a date, as a local Date. */
export const mondayOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));

export const ROLE_HINT: Record<Access, string> = {
  Owner: 'Full access, including payouts and closing the business.',
  Admin: 'Manages bookings, catalog, team and reports. No payouts.',
  Staff: 'Sees bookings and the roster, checks people in and scans codes.',
  'No access': 'Bookable, but doesn’t use the WHA app. Add an email to invite them.',
};
export const OFF_TYPES = ['Annual leave', 'Sick', 'Personal', 'Training'];
/** Time off of this type is blocked time from the calendar, not someone's leave. */
export const BLOCKED_TYPE = 'Blocked';
export const SHIFT_REPEAT = ['This week only', 'Every week'] as const;
export const SHIFT_HOURS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21];

export const ROSTER_DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** 9 → "9am", 13.5 → "1:30pm" (roster cells and chips). */
export const fmtHour = (h: number) => {
  const hr = Math.floor(h);
  const m = Math.round((h - hr) * 60);
  return `${hr % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''}${hr < 12 ? 'am' : 'pm'}`;
};
/** 9 → "9:00 am". */
export const fmtHourLong = (h: number) => {
  const hr = Math.floor(h);
  const m = Math.round((h - hr) * 60);
  return `${hr % 12 || 12}:${String(m).padStart(2, '0')} ${hr < 12 ? 'am' : 'pm'}`;
};
export const shiftHours = (sh: Shift) => (!sh ? 0 : sh[1] - sh[0] + (sh.length === 4 ? sh[3] - sh[2] : 0));

// ---- Invites to join a team (the invitee's side) ----

/** "Ravi invited you to join the team as staff." */
export const inviteLine = (i: Pick<Invite, 'invited_by' | 'role'> | undefined) =>
  i ? `${i.invited_by ?? 'The business'} invited you to join the team as ${i.role === 'admin' ? 'an admin' : 'staff'}.` : 'You’ve been invited to join a business’s team on WHA.';

/** Role, what it can do and when the invite runs out. */
export const inviteRows = (i: Pick<Invite, 'role' | 'expires_at'>) => [
  { label: 'Role', value: ROLE_OF[i.role] },
  { label: 'Access', value: ROLE_HINT[ROLE_OF[i.role]] },
  { label: 'Expires', value: new Date(i.expires_at).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }) },
];

/** For the account switcher: "Invited as staff". */
export const inviteSub = (i: Pick<Invite, 'role'>) => `Invited as ${i.role === 'admin' ? 'admin' : 'staff'} · Tap to answer`;
