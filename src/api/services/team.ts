import { api } from '../client';
import type { ApiEmployee } from './businesses';

/**
 * A business's team. Access (owners, admins, staff and invites) is on the
 * mobile API (`/businesses/:id/members`); the bookable profiles behind them,
 * with their weekly hours, shift changes and time off, are the website's
 * employee routes, acting for the business with `X-Business-Id`.
 */

export type MemberRole = 'owner' | 'admin' | 'staff';

export type Member = {
  id: string;
  user_id: string | null;
  name: string | null;
  /** Not shown to staff. */
  email?: string | null;
  image: string | null;
  role: MemberRole;
  status: 'active' | 'invited';
  invite_sent_at: string | null;
  invite_expires_at: string | null;
  expired: boolean;
  joined_at: string | null;
  /** Their bookable profile (services and hours). */
  employee_id: string | null;
  is_you: boolean;
};

export type Weekday = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
export type ShiftTimes = { start: string; end: string }[];
export type DaySchedule = { day_of_week: Weekday; is_working: boolean; shifts: ShiftTimes };

export type Employee = ApiEmployee & { email?: string; availability_schedule?: DaySchedule[] };

/** One date's hours instead of the usual week. */
export type ShiftOverride = { _id: string; employee_id: string; date: string; is_day_off: boolean; shifts: ShiftTimes };

/** Time off; blocked time from the calendar is stored here too, as type "Blocked". */
export type TimeOffEntry = { _id: string; employee_id: string; type: string; start_time: string; end_time: string; reason?: string };

export type NewEmployee = { full_name: string; email?: string; job_title?: string; is_active: boolean };

const auth = { auth: 'required' } as const;
const at = (id: string, rest = '') => `/businesses/${encodeURIComponent(id)}/members${rest}`;
const dash = (id: string) => ({ ...auth, businessId: id });
const enc = encodeURIComponent;

/** Employee routes take form data; only the fields sent change. */
const employeeForm = (e: Partial<NewEmployee>) => {
  const form = new FormData();
  for (const [k, v] of Object.entries(e)) if (v !== undefined) form.append(k, String(v));
  return form;
};

export const teamApi = {
  members: (id: string) => api.get<{ members: Member[] }>(at(id), undefined, auth).then((r) => r.members),
  invite: (id: string, m: { email: string; role: Exclude<MemberRole, 'owner'>; name?: string; employee_id?: string }) => api.post<{ member: Member }>(at(id), m, auth),
  update: (id: string, memberId: string, p: { role?: Exclude<MemberRole, 'owner'>; employee_id?: string | null }) => api.patch<{ member: Member }>(at(id, `/${enc(memberId)}`), p, auth),
  remove: (id: string, memberId: string) => api.del(at(id, `/${enc(memberId)}`), undefined, auth),
  resend: (id: string, memberId: string) => api.post<{ member: Member }>(at(id, `/${enc(memberId)}/resend`), undefined, auth),

  employees: (id: string) => api.get<{ data: Employee[] }>('/api/employees', undefined, dash(id)).then((r) => r.data),
  createEmployee: (id: string, e: NewEmployee) => api.post<{ data: Employee }>('/api/employees', employeeForm(e), dash(id)).then((r) => r.data),
  updateEmployee: (id: string, employeeId: string, e: Partial<NewEmployee>) => api.post(`/api/employees/${enc(employeeId)}`, employeeForm(e), dash(id)),
  deleteEmployee: (id: string, employeeId: string) => api.del(`/api/employees/${enc(employeeId)}`, undefined, dash(id)),
  setSchedule: (id: string, employeeId: string, schedule: DaySchedule[]) => api.patch(`/api/employees/${enc(employeeId)}/schedule`, { availability_schedule: schedule }, dash(id)),

  overrides: (id: string, weekStart: string, weekEnd: string) =>
    api.get<{ data: ShiftOverride[] }>('/api/employees/shift-overrides', { week_start: weekStart, week_end: weekEnd }, dash(id)).then((r) => r.data),
  setOverride: (id: string, o: Omit<ShiftOverride, '_id'>) => api.post('/api/employees/shift-overrides', o, dash(id)),
  clearOverride: (id: string, overrideId: string) => api.del(`/api/employees/shift-overrides/${enc(overrideId)}`, undefined, dash(id)),

  /** Time off overlapping today onwards. */
  timeOff: (id: string, from: string) => api.get<{ data: TimeOffEntry[] }>('/api/employees/time-off', { start_date: from, end_date: '2100-01-01T00:00:00.000Z' }, dash(id)).then((r) => r.data),
  addTimeOff: (id: string, t: { employee_id: string; type: string; start_time: string; end_time: string }) => api.post('/api/employees/time-off', { ...t, approved: true }, dash(id)),
  removeTimeOff: (id: string, offId: string) => api.del(`/api/employees/time-off/${enc(offId)}`, undefined, dash(id)),

  /** Who does a service: the whole list replaces the old one. */
  setServiceTeam: (id: string, serviceId: string, employeeIds: string[]) => api.post(`/api/services/single/${enc(serviceId)}`, { assigned_employees: employeeIds }, dash(id)),
};
