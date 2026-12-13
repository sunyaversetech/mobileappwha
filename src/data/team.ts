import { palette } from '@/theme';

/** One working day: start and end hour, or a split shift (start, break, back, finish). Hours are decimal 24h. */
export type Shift = null | [number, number] | [number, number, number, number];
export type TeamRole = 'Owner' | 'Admin' | 'Staff';

export type TeamMember = {
  id: string;
  name: string;
  email: string;
  title: string;
  role: TeamRole;
  svcs: string[];
  /** Customers can pick them in the app. */
  book: boolean;
  bg: string;
  /** Usual week, Monday first. */
  pat: Shift[];
  invited?: boolean;
};

export type TimeOff = { id: string; who: string; type: string; from: string; to: string };

export const TEAM_SERVICES = ['Men’s haircut', 'Skin fade', 'Kids cut', 'Beard trim & line-up', 'Hot towel shave', 'Hair wash & style'];

/** A week with no shifts (owners, new invites). */
export const NO_SHIFTS: Shift[] = [null, null, null, null, null, null, null];

export const TEAM_MEMBERS: TeamMember[] = [
  { id: 'u0', name: 'Alex Morgan', email: 'alex.morgan@email.com', title: 'Owner', role: 'Owner', svcs: [], book: false, bg: palette.blue100, pat: NO_SHIFTS },
  {
    id: 'u1',
    name: 'Marco Rossi',
    email: 'marco@fadetheory.com.au',
    title: 'Senior barber',
    role: 'Admin',
    svcs: ['Men’s haircut', 'Skin fade', 'Hair wash & style'],
    book: true,
    bg: palette.amber100,
    pat: [null, [9, 17], [9, 17], [9, 17], [9, 17], [8, 16], null],
  },
  {
    id: 'u2',
    name: 'Jay Tran',
    email: 'jay@fadetheory.com.au',
    title: 'Fades specialist',
    role: 'Staff',
    svcs: ['Men’s haircut', 'Skin fade', 'Kids cut', 'Hair wash & style'],
    book: true,
    bg: palette.green50,
    pat: [null, [10, 18], [10, 18], [10, 18], [10, 18], null, [10, 15]],
  },
  {
    id: 'u3',
    name: 'Ali Khan',
    email: 'ali@fadetheory.com.au',
    title: 'Beards & shaves',
    role: 'Staff',
    svcs: ['Men’s haircut', 'Beard trim & line-up', 'Hot towel shave', 'Hair wash & style'],
    book: true,
    bg: palette.violet50,
    pat: [null, null, [9, 17], [9, 13, 16, 20], [9, 17], [8, 16], [10, 15]],
  },
];

/** Background for people who were just invited. */
export const INVITED_BG = palette.amber50;

export const TIME_OFF: TimeOff[] = [
  { id: 'o1', who: 'Jay Tran', type: 'Annual leave', from: '2026-12-21', to: '2026-12-27' },
  { id: 'o2', who: 'Marco Rossi', type: 'Personal', from: '2026-12-04', to: '2026-12-04' },
];

export const TEAM_ROLES: TeamRole[] = ['Owner', 'Admin', 'Staff'];
export const ROLE_HINT: Record<TeamRole, string> = {
  Owner: 'Full access, including payouts and deleting the business.',
  Admin: 'Manages bookings, catalog, team and reports. No payouts.',
  Staff: 'Sees their own bookings and roster only.',
};
export const OFF_TYPES = ['Annual leave', 'Sick', 'Personal', 'Training'];
export const SHIFT_REPEAT = ['This week only', 'Every week'] as const;
export const SHIFT_HOURS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21];

export const ROSTER_DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
/** Monday of the current roster week. */
export const ROSTER_MONDAY = new Date(2026, 10, 30);
/** Opening hours shown in the shift editor, Monday first. */
export const OPEN_HOURS = ['Closed', '9:00 am – 6:00 pm', '9:00 am – 6:00 pm', '9:00 am – 8:00 pm', '9:00 am – 6:00 pm', '8:00 am – 4:00 pm', '10:00 am – 3:00 pm'];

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
