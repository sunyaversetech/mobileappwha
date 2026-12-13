import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fromShift, serviceTeam, withDay, type Access, type Shift, type TeamRow } from '@/data/team';
import type { ApiService } from '../services/businesses';
import { teamApi, type MemberRole } from '../services/team';
import { useApiMutation } from './useApiMutation';
import { useBiz } from './useBiz';
import { bizBookingKeys } from './useBizBookings';

export const teamKeys = {
  all: (id: string) => ['biz', id, 'team'] as const,
  members: (id: string) => ['biz', id, 'team', 'members'] as const,
  overrides: (id: string, weekStart: string) => ['biz', id, 'team', 'overrides', weekStart] as const,
  timeOff: (id: string) => ['biz', id, 'team', 'timeoff'] as const,
};

/** Owners, admins, staff and open invites (staff see active members only). */
export function useMembers() {
  const { id, acting } = useBiz();
  return useQuery({ queryKey: teamKeys.members(id ?? ''), queryFn: () => teamApi.members(id!), enabled: acting && !!id });
}

/** Changed hours for the week starting `weekStart` (owners and admins). */
export function useShiftOverrides(weekStart: string, weekEnd: string, on = true) {
  const { id, acting } = useBiz();
  return useQuery({ queryKey: teamKeys.overrides(id ?? '', weekStart), queryFn: () => teamApi.overrides(id!, weekStart, weekEnd), enabled: on && acting && !!id });
}

/** Time off from `from` on (owners and admins). */
export function useTimeOff(from: string, on = true) {
  const { id, acting } = useBiz();
  return useQuery({ queryKey: teamKeys.timeOff(id ?? ''), queryFn: () => teamApi.timeOff(id!, from), enabled: on && acting && !!id });
}

/** A team change; the team, profiles, services and calendar refetch. */
function useTeamChange<T>(fn: (id: string, v: T) => Promise<unknown>, success: string | ((v: T) => string), onSuccess?: () => void) {
  const { id } = useBiz();
  const qc = useQueryClient();
  return useApiMutation((v: T) => fn(id!, v), {
    invalidate: id ? [teamKeys.all(id), bizBookingKeys.services(id), bizBookingKeys.all(id)] : [],
    success: (_, v) => (typeof success === 'function' ? success(v) : success),
    onSuccess: () => {
      // Shift changes move free times customers see.
      void qc.invalidateQueries({ queryKey: ['slots'] });
      onSuccess?.();
    },
  });
}

export type MemberForm = { name: string; email: string; title: string; role: Access; svcs: string[]; book: boolean };

const lower = (r: Access): Exclude<MemberRole, 'owner'> | null => (r === 'Admin' ? 'admin' : r === 'Staff' ? 'staff' : null);

/**
 * Saves the member sheet: their bookable profile (created when they become
 * bookable or do a service), the services they do, then their access (an
 * invite for someone new, or a role change).
 */
async function saveMember(id: string, row: TeamRow | null, f: MemberForm, services: ApiService[]) {
  const name = f.name.trim();
  const email = f.email.trim();
  let empId = row?.employee?._id ?? null;
  if (row?.employee) {
    const e = row.employee;
    const patch = {
      ...(name !== e.full_name ? { full_name: name } : {}),
      ...(f.title !== (e.job_title ?? '') ? { job_title: f.title } : {}),
      ...(f.book !== e.is_active ? { is_active: f.book } : {}),
    };
    if (Object.keys(patch).length) await teamApi.updateEmployee(id, e._id, patch);
  } else if (f.book || f.svcs.length) {
    empId = (await teamApi.createEmployee(id, { full_name: name, email: email || undefined, job_title: f.title || undefined, is_active: f.book }))._id;
  }
  if (empId) {
    for (const s of services) {
      const ids = serviceTeam(s);
      const want = f.svcs.includes(s.name);
      if (ids.includes(empId) !== want) await teamApi.setServiceTeam(id, s._id, want ? [...ids, empId] : ids.filter((x) => x !== empId));
    }
  }
  const role = lower(f.role);
  if (!row?.member) {
    if (role && email) await teamApi.invite(id, { email, role, name, employee_id: empId ?? undefined });
    return;
  }
  const change = {
    ...(role && row.role !== f.role && row.role !== 'Owner' ? { role } : {}),
    ...(empId && row.member.employee_id !== empId ? { employee_id: empId } : {}),
  };
  if (Object.keys(change).length) await teamApi.update(id, row.member.id, change);
}

export function useSaveMember(services: ApiService[], onSuccess?: () => void) {
  return useTeamChange((id, v: { row: TeamRow | null; form: MemberForm }) => saveMember(id, v.row, v.form, services), (v) => (v.row ? 'Saved.' : lower(v.form.role) ? `Invite sent to ${v.form.email.trim()}.` : `${v.form.name.trim()} added.`), onSuccess);
}

/** Removes a member (or cancels an invite); a profile without app access is deleted. */
export function useRemoveMember(onSuccess?: () => void) {
  return useTeamChange((id, row: TeamRow) => (row.member ? teamApi.remove(id, row.member.id) : teamApi.deleteEmployee(id, row.employee!._id)), (row) => `${row.name} removed.`, onSuccess);
}

export function useResendInvite() {
  return useTeamChange((id, memberId: string) => teamApi.resend(id, memberId), 'Invite sent again.');
}

/** One date's hours, or a weekday's usual hours (then that date's own change is dropped). */
export function useSaveShift(onSuccess?: () => void) {
  return useTeamChange(
    async (id, v: { row: TeamRow; day: number; date: string; shift: Shift; everyWeek: boolean; overrideId?: string }) => {
      const e = v.row.employee!;
      if (!v.everyWeek) return teamApi.setOverride(id, { employee_id: e._id, date: v.date, is_day_off: !v.shift, shifts: fromShift(v.shift) });
      await teamApi.setSchedule(id, e._id, withDay(e, v.day, v.shift));
      if (v.overrideId) await teamApi.clearOverride(id, v.overrideId);
    },
    'Shift saved.',
    onSuccess,
  );
}

/** Copies each person's hours for a week onto the dates a week later. */
export function useCopyWeek(onSuccess?: () => void) {
  return useTeamChange(
    (id, days: { employee_id: string; date: string; shift: Shift }[]) => Promise.all(days.map((d) => teamApi.setOverride(id, { employee_id: d.employee_id, date: d.date, is_day_off: !d.shift, shifts: fromShift(d.shift) }))),
    'Copied to next week.',
    onSuccess,
  );
}

export function useAddTimeOff(onSuccess?: () => void) {
  return useTeamChange((id, t: Parameters<typeof teamApi.addTimeOff>[1]) => teamApi.addTimeOff(id, t), 'Time off saved.', onSuccess);
}

export function useRemoveTimeOff() {
  return useTeamChange((id, offId: string) => teamApi.removeTimeOff(id, offId), 'Time off removed.');
}
