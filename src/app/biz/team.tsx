import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useBiz } from '@/api/hooks/useBiz';
import { useBizServices, useBizTeamMembers } from '@/api/hooks/useBizBookings';
import { useBusiness } from '@/api/hooks/useBusiness';
import { useAddTimeOff, useCopyWeek, useMembers, useRemoveMember, useRemoveTimeOff, useResendInvite, useSaveMember, useSaveShift, useShiftOverrides, useTimeOff, type MemberForm } from '@/api/hooks/useTeam';
import { ChipGroup } from '@/components/common/ChipGroup';
import { DateRangeFields } from '@/components/common/DateField';
import { LoadState, combineQueries } from '@/components/common/LoadState';
import { AppText, Avatar, Button, ConfirmSheet, GroupLabel, Header, Icon, IconButton, Screen, Sheet, SheetButtons, SwitchRow, Tap, TextField, UnderlineTabs } from '@/components/ui';
import { fmtIso, toIso } from '@/data/biz';
import { MONTHS } from '@/data/catalog';
import {
  BLOCKED_TYPE,
  OFF_TYPES,
  ROLE_HINT,
  ROSTER_DOW,
  SHIFT_HOURS,
  SHIFT_REPEAT,
  fmtHour,
  fmtHourLong,
  mondayOf,
  shiftHours,
  shiftOn,
  teamRows,
  type Access,
  type Shift,
  type TeamRow,
} from '@/data/team';
import { initials } from '@/lib/text';
import { usePullRefresh } from '@/lib/usePullRefresh';
import { DEFAULT_ZONE, addDaysYmd, atZone, auTimeZone, ymdIn } from '@/lib/zone';
import { colors, gutter, radius, size, spacing, type ColorToken } from '@/theme';

type Tab = 'Members' | 'Roster' | 'Time off';
type ShiftForm = { on: boolean; a: number; b: number; split: boolean; a2: number; b2: number; rep: (typeof SHIFT_REPEAT)[number] };

const NAME_COL = 70;
const CELL_H = 52;
const CELL_GAP = 4;
const LEGEND = 12;
const NEW_SHIFT: ShiftForm = { on: true, a: 9, b: 17, split: false, a2: 13, b2: 17, rep: 'This week only' };
const EMPTY_FORM: MemberForm = { name: '', email: '', title: '', role: 'Staff', svcs: [], book: true };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const dmy = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
const first = (n: string) => n.split(' ')[0];

/** Team members and access, weekly roster with shifts, and time off (BizTeam). */
export default function BizTeam() {
  const { business, summary, role: myRole } = useBiz();
  const manage = myRole === 'owner' || myRole === 'admin';
  const tz = auTimeZone(business?.latitude, business?.longitude) ?? DEFAULT_ZONE;
  const [today] = useState(() => new Date());
  const todayIso = toIso(today);
  const [tab, setTab] = useState<Tab>('Members');
  const [sheet, setSheet] = useState<'mem' | 'shift' | 'off' | 'rm' | null>(null);
  const [mem, setMem] = useState<string | null>(null);
  const [mf, setMf] = useState<MemberForm>(EMPTY_FORM);
  const [wk, setWk] = useState(0);
  const [copied, setCopied] = useState<Record<number, boolean>>({});
  const [cell, setCell] = useState<{ m: string; i: number } | null>(null);
  const [sf, setSf] = useState<ShiftForm>(NEW_SHIFT);
  const [of, setOf] = useState({ who: '', type: OFF_TYPES[0], from: todayIso, to: todayIso });

  const monday = new Date(mondayOf(today).getFullYear(), mondayOf(today).getMonth(), mondayOf(today).getDate() + wk * 7);
  const dayOf = (i: number) => new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
  const weekStart = toIso(monday);
  const weekEnd = toIso(dayOf(6));

  const members = useMembers();
  const employees = useBizTeamMembers();
  const services = useBizServices();
  const overrides = useShiftOverrides(weekStart, weekEnd, manage);
  const offsQ = useTimeOff(todayIso, manage);
  const hours = useBusiness(summary?.id).data?.hours;
  const refresh = usePullRefresh(members, employees, overrides, offsQ);
  const loading = manage ? combineQueries(members, employees, services) : members;

  const team = teamRows(members.data ?? [], manage ? (employees.data ?? []) : [], services.data ?? []);
  const svcNames = [...new Set((services.data ?? []).filter((s) => s.is_active).map((s) => s.name))];
  const ovMap = new Map((overrides.data ?? []).map((o) => [`${o.employee_id}|${o.date}`, o]));
  const rostered = team.filter((m) => m.employee);
  const nameOf = (employeeId: string) => team.find((m) => m.employee?._id === employeeId)?.name ?? 'Team member';
  const offs = (offsQ.data ?? [])
    .filter((o) => o.type !== BLOCKED_TYPE)
    .map((o) => ({ ...o, who: nameOf(o.employee_id), from: ymdIn(new Date(o.start_time), tz), to: ymdIn(new Date(new Date(o.end_time).getTime() - 1), tz) }));
  const cur = team.find((m) => m.key === mem);
  const cm = cell ? team.find((m) => m.key === cell.m) : undefined;
  const sunday = dayOf(6);

  const roles: Access[] = cur?.role === 'Owner' ? ['Owner'] : [...(myRole === 'owner' ? (['Admin'] as const) : []), 'Staff', ...(!cur?.member ? (['No access'] as const) : [])];
  const emailOk = !mf.email.trim() || EMAIL.test(mf.email.trim());
  const okMem = !!mf.name.trim() && emailOk && (cur || mf.role === 'No access' || !!mf.email.trim());
  const close = () => setSheet(sheet === 'rm' ? 'mem' : null);
  const setM = (p: Partial<MemberForm>) => setMf({ ...mf, ...p });
  const setS = (p: Partial<ShiftForm>) => setSf({ ...sf, ...p });

  const save = useSaveMember(services.data ?? [], () => setSheet(null));
  const remove = useRemoveMember(() => setSheet(null));
  const resend = useResendInvite();
  const saveShift = useSaveShift(() => setSheet(null));
  const copy = useCopyWeek(() => setCopied({ ...copied, [wk + 1]: true }));
  const addOff = useAddTimeOff(() => {
    setSheet(null);
    setTab('Time off');
  });
  const removeOff = useRemoveTimeOff();

  const offOn = (name: string, d: Date) => {
    const iso = toIso(d);
    return offs.some((o) => o.who === name && iso >= o.from && iso <= o.to);
  };
  const shiftOf = (m: TeamRow, i: number): Shift => shiftOn(m, i, toIso(dayOf(i)), ovMap);

  const openMember = (m: TeamRow | null) => {
    setMem(m?.key ?? null);
    setMf(m ? { name: m.name, email: m.email, title: m.title, role: m.role, svcs: m.svcs.slice(), book: m.book } : EMPTY_FORM);
    setSheet('mem');
  };
  const openShift = (m: TeamRow, i: number) => {
    const sh = shiftOf(m, i);
    setCell({ m: m.key, i });
    setSf(sh ? { on: true, a: sh[0], b: sh[1], split: sh.length > 2, a2: sh[2] ?? 13, b2: sh[3] ?? sh[1], rep: 'This week only' } : NEW_SHIFT);
    setSheet('shift');
  };
  const submitShift = () => {
    if (!cell || !cm?.employee) return;
    const date = toIso(dayOf(cell.i));
    saveShift.mutate({
      row: cm,
      day: cell.i,
      date,
      shift: sf.on ? (sf.split ? [sf.a, sf.b, sf.a2, sf.b2] : [sf.a, sf.b]) : null,
      everyWeek: sf.rep === 'Every week',
      overrideId: ovMap.get(`${cm.employee._id}|${date}`)?._id,
    });
  };
  const copyWeek = () =>
    copy.mutate(rostered.flatMap((m) => ROSTER_DOW.map((_, i) => ({ employee_id: m.employee!._id, date: addDaysYmd(toIso(dayOf(i)), 7), shift: shiftOf(m, i) }))));
  const openOff = () => {
    setOf({ who: rostered[0]?.name ?? '', type: OFF_TYPES[0], from: todayIso, to: todayIso });
    setSheet('off');
  };
  const saveOff = () => {
    const who = rostered.find((m) => m.name === of.who)?.employee;
    if (!who) return;
    const to = of.to < of.from ? of.from : of.to;
    addOff.mutate({ employee_id: who._id, type: of.type, start_time: atZone(of.from, 0, 0, tz).toISOString(), end_time: atZone(addDaysYmd(to, 1), 0, 0, tz).toISOString() });
  };
  const headAct = () => {
    if (tab === 'Time off') openOff();
    else if (tab === 'Roster' && rostered[0]) openShift(rostered[0], 0);
    else openMember(null);
  };
  const tabs: Tab[] = manage ? ['Members', 'Roster', 'Time off'] : ['Members'];

  return (
    <Screen background={colors.surfaceSoft}>
      <Header title="Team" large right={manage ? <Button label={tab === 'Time off' ? 'Time off' : tab === 'Roster' ? 'Shift' : 'Add'} icon="plus" variant="outline" size="sm" onPress={headAct} /> : undefined}>
        {tabs.length > 1 ? <UnderlineTabs items={tabs.map((t) => ({ key: t, label: t }))} value={tab} onChange={setTab} layout="fill" style={styles.tabs} /> : null}
      </Header>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body} refreshControl={refresh}>
        <LoadState query={loading}>
          {tab === 'Members' ? (
            <>
              {team.map((m) => {
                const hrs = m.pat.reduce((a, _, i) => a + shiftHours(shiftOf(m, i)), 0);
                const st: { text: string; ink: ColorToken } = m.invited
                  ? { text: m.expired ? 'Invite expired' : 'Waiting to accept', ink: 'warningStrong' }
                  : m.book
                    ? { text: `Bookable online · ${hrs} hrs this week`, ink: 'successStrong' }
                    : { text: 'Not bookable', ink: 'inkMuted' };
                const sub = m.you ? 'You' : m.invited ? 'Invite sent' : m.title || (m.role === 'No access' ? 'No app access' : m.role);
                return (
                  <Tap key={m.key} disabled={!manage} onPress={() => openMember(m)} accessibilityLabel={`${m.name}, ${m.role}. ${st.text}${manage ? '. Edit' : ''}`} style={styles.member}>
                    <Avatar initials={initials(m.name)} size={size.avatar} background={m.bg} image={m.member?.image ?? undefined} />
                    <View style={styles.flex}>
                      <AppText variant="rowTitleLg" weight="bold">
                        {m.name}
                      </AppText>
                      <AppText variant="bodySm" color="inkMuted">{`${m.role === 'No access' ? 'Profile' : m.role} · ${sub}`}</AppText>
                      <AppText variant="caption" weight="semibold" color={st.ink}>
                        {st.text}
                      </AppText>
                    </View>
                    {manage ? <Icon name="chevronRight" size={size.iconSm + 2} strokeWidth={2.4} /> : null}
                  </Tap>
                );
              })}
              <AppText variant="bodySm" color="inkMuted" lineHeight={19}>
                {manage
                  ? 'Tap someone to change their role, services or online booking. Owners and admins can manage the business; staff see bookings and the roster.'
                  : 'Owners and admins manage the team, the roster and time off.'}
              </AppText>
            </>
          ) : null}

          {tab === 'Roster' ? (
            <>
              <View style={styles.week}>
                <IconButton icon="back" tone="muted" size={size.chip} iconSize={size.iconSm + 2} accessibilityLabel="Previous week" onPress={() => setWk(wk - 1)} />
                <View style={styles.weekText}>
                  <AppText variant="rowTitle" weight="bold" align="center">
                    {wk === 0 ? 'This week' : wk === 1 ? 'Next week' : wk === -1 ? 'Last week' : `Week of ${dmy(monday)}`}
                  </AppText>
                  <AppText variant="caption" color="inkMuted" align="center">{`${dmy(monday)} – ${dmy(sunday)}`}</AppText>
                </View>
                <IconButton icon="chevronRight" tone="muted" size={size.chip} iconSize={size.iconSm + 2} accessibilityLabel="Next week" onPress={() => setWk(wk + 1)} />
              </View>

              <View style={styles.heads}>
                <View style={styles.nameCol} />
                {ROSTER_DOW.map((dow, i) => (
                  <View key={dow} style={styles.dayCol}>
                    <AppText variant="caption" size="eyebrow" weight="bold" color="inkMuted" align="center">
                      {dow}
                    </AppText>
                    <AppText variant="bodySm" weight="bold" align="center">
                      {String(dayOf(i).getDate())}
                    </AppText>
                  </View>
                ))}
              </View>

              {rostered.map((m) => {
                let tot = 0;
                const cells = ROSTER_DOW.map((dow, i) => {
                  const d = dayOf(i);
                  const off = offOn(m.name, d);
                  const sh = off ? null : shiftOf(m, i);
                  tot += shiftHours(sh);
                  return { dow, d, off, sh, i };
                });
                return (
                  <View key={m.key} style={styles.rosterRow}>
                    <View style={styles.nameCol}>
                      <AppText variant="bodySm" weight="bold" numberOfLines={1}>
                        {first(m.name)}
                      </AppText>
                      <AppText variant="caption" size="eyebrow" color="inkMuted">{`${tot} hrs`}</AppText>
                    </View>
                    {cells.map(({ dow, d, off, sh, i }) => (
                      <Tap
                        key={dow}
                        onPress={() => (off ? setTab('Time off') : openShift(m, i))}
                        accessibilityLabel={`${m.name}, ${dow} ${d.getDate()}: ${off ? 'time off' : sh ? `${fmtHourLong(sh[0])} to ${fmtHourLong(sh[sh.length - 1])}` : 'not working'}. Edit`}
                        style={[styles.cell, off ? styles.cellOff : sh ? styles.cellOn : styles.cellNone]}
                      >
                        <AppText variant="caption" size="micro" weight="bold" lineHeight={12} color={off ? 'warningStrong' : sh ? 'ink' : 'inkFaint'}>
                          {off ? 'Off' : sh ? fmtHour(sh[0]) : ''}
                        </AppText>
                        <AppText variant="caption" size="micro" weight="bold" lineHeight={12} color={off ? 'warningStrong' : sh ? 'ink' : 'inkFaint'}>
                          {off ? 'leave' : sh ? (sh.length > 2 ? 'split' : fmtHour(sh[1])) : '—'}
                        </AppText>
                      </Tap>
                    ))}
                  </View>
                );
              })}
              {!rostered.length ? (
                <AppText variant="body" color="inkMuted" align="center" style={styles.none}>
                  No one is bookable yet. Add a team member and turn on online booking.
                </AppText>
              ) : null}

              <View style={styles.legend}>
                {[
                  { label: 'Shift', style: styles.cellOn },
                  { label: 'Time off', style: styles.cellOff },
                  { label: 'Not working', style: styles.cellNone },
                ].map((l) => (
                  <View key={l.label} style={styles.legendItem}>
                    <View style={[styles.swatch, l.style]} />
                    <AppText variant="caption" color="inkMuted">
                      {l.label}
                    </AppText>
                  </View>
                ))}
              </View>
              <Button
                label={copied[wk + 1] ? 'Copied to next week ✓' : 'Copy this week to next week'}
                variant="outline"
                size="md"
                block
                loading={copy.isPending}
                disabled={!rostered.length || overrides.isPending}
                onPress={copyWeek}
              />
              <AppText variant="bodySm" color="inkMuted" lineHeight={19}>
                Tap a day to add or change a shift. Customers can only book someone while they’re rostered on and the business is open.
              </AppText>
            </>
          ) : null}

          {tab === 'Time off' ? (
            <>
              {offs.map((o) => (
                <View key={o._id} style={styles.member}>
                  <View style={styles.offIcon}>
                    <Icon name="calendar" size={size.icon - 2} color="warningStrong" strokeWidth={2} />
                  </View>
                  <View style={styles.flex}>
                    <AppText variant="rowTitle" weight="bold">
                      {o.who}
                    </AppText>
                    <AppText variant="bodySm" color="inkMuted">{`${o.type} · ${o.from === o.to ? fmtIso(o.from) : `${fmtIso(o.from)} – ${fmtIso(o.to)}`}`}</AppText>
                  </View>
                  <Button label="Remove" variant="outline" size="xs" disabled={removeOff.isPending} accessibilityLabel={`Remove time off for ${o.who}`} onPress={() => removeOff.mutate(o._id)} />
                </View>
              ))}
              {!offs.length ? (
                <AppText variant="body" color="inkMuted" align="center" style={styles.none}>
                  No time off booked.
                </AppText>
              ) : null}
              <AppText variant="bodySm" color="inkMuted" lineHeight={19}>
                Time off blocks bookings for that person and shows on the roster.
              </AppText>
            </>
          ) : null}
        </LoadState>
      </ScrollView>

      <Sheet
        visible={sheet === 'mem'}
        onClose={close}
        title={cur ? `Edit ${first(cur.name)}` : 'Add team member'}
        footer={<SheetButtons onCancel={close} label={cur ? 'Save' : mf.role === 'No access' ? 'Add' : 'Send invite'} disabled={!okMem || save.isPending} onPress={() => save.mutate({ row: cur ?? null, form: mf })} />}
      >
        <TextField label="Name" value={mf.name} onChangeText={(name) => setM({ name })} placeholder="Full name" autoCapitalize="words" editable={!cur?.member || !!cur.employee} />
        <TextField
          label="Email"
          value={mf.email}
          onChangeText={(email) => setM({ email })}
          placeholder="name@email.com"
          keyboardType="email-address"
          autoCapitalize="none"
          editable={!cur?.member}
          error={emailOk ? undefined : 'Enter a valid email'}
        />
        <TextField label="Job title" value={mf.title} onChangeText={(title) => setM({ title })} placeholder="e.g. Senior barber" />
        <View style={styles.field}>
          <ChipGroup label="Access" options={roles} value={mf.role} onChange={(role) => setM({ role })} />
          <AppText variant="caption" color="inkMuted">
            {ROLE_HINT[mf.role]}
          </AppText>
        </View>
        {svcNames.length ? <ChipGroup label="Services they do" options={svcNames} multi={mf.svcs} onChange={(v) => setM({ svcs: mf.svcs.includes(v) ? mf.svcs.filter((x) => x !== v) : [...mf.svcs, v] })} /> : null}
        <SwitchRow label="Bookable online" sub="Customers can pick them in the app" value={mf.book} onChange={(book) => setM({ book })} last />
        {cur?.invited && cur.member ? (
          <Tap onPress={() => resend.mutate(cur.member!.id)} disabled={resend.isPending} style={styles.link}>
            <AppText variant="body" weight="semibold" color="link">
              Send the invite again
            </AppText>
          </Tap>
        ) : null}
        {cur && cur.role !== 'Owner' && !cur.you ? (
          <Tap onPress={() => setSheet('rm')} style={styles.link}>
            <AppText variant="body" weight="semibold" color="link">
              {cur.invited ? 'Cancel invite' : 'Remove from team'}
            </AppText>
          </Tap>
        ) : null}
      </Sheet>

      <Sheet
        visible={sheet === 'shift' && !!cm}
        onClose={close}
        title={cm && cell ? `${first(cm.name)} · ${ROSTER_DOW[cell.i]} ${dmy(dayOf(cell.i))}` : ''}
        subtitle={hours ? `Business hours that day: ${hours[cell?.i ?? 0]}` : undefined}
        footer={<SheetButtons onCancel={close} label="Save shift" disabled={saveShift.isPending} onPress={submitShift} />}
      >
        <SwitchRow label="Working this day" sub={sf.on ? 'Customers can book them in these hours' : 'Not bookable this day'} value={sf.on} onChange={(on) => setS({ on })} last />
        {sf.on ? (
          <>
            <GroupLabel>Shift</GroupLabel>
            <ChipGroup label="Starts" options={SHIFT_HOURS.slice(0, -1).map(fmtHour)} value={fmtHour(sf.a)} onChange={(l) => setHour(l, (a) => setS({ a, b: Math.max(sf.b, a + 1) }))} />
            <ChipGroup label="Ends" options={SHIFT_HOURS.filter((h) => h > sf.a).map(fmtHour)} value={fmtHour(sf.b)} onChange={(l) => setHour(l, (b) => setS({ b }))} />
            <SwitchRow
              label="Add a break (split shift)"
              sub={sf.split ? `Off between ${fmtHourLong(sf.b)} and ${fmtHourLong(sf.a2)}` : 'e.g. 9–1, then 4–8'}
              value={sf.split}
              onChange={(split) => setS({ split, a2: Math.max(sf.a2, sf.b + 1), b2: Math.max(sf.b2, sf.b + 3) })}
              last
            />
            {sf.split ? (
              <>
                <ChipGroup label="Back from break" options={SHIFT_HOURS.filter((h) => h > sf.b).map(fmtHour)} value={fmtHour(sf.a2)} onChange={(l) => setHour(l, (a2) => setS({ a2, b2: Math.max(sf.b2, a2 + 1) }))} />
                <ChipGroup label="Finishes" options={SHIFT_HOURS.filter((h) => h > sf.a2).map(fmtHour)} value={fmtHour(sf.b2)} onChange={(l) => setHour(l, (b2) => setS({ b2 }))} />
              </>
            ) : null}
          </>
        ) : null}
        <ChipGroup label="Repeat" options={SHIFT_REPEAT} value={sf.rep} onChange={(rep) => setS({ rep })} />
      </Sheet>

      <Sheet visible={sheet === 'off'} onClose={close} title="Add time off" footer={<SheetButtons onCancel={close} label="Save time off" disabled={!of.who || addOff.isPending} onPress={saveOff} />}>
        <ChipGroup label="Team member" options={rostered.map((m) => m.name)} value={of.who} onChange={(who) => setOf({ ...of, who })} />
        <ChipGroup label="Type" options={OFF_TYPES} value={of.type} onChange={(type) => setOf({ ...of, type })} />
        <DateRangeFields from={of.from < todayIso ? todayIso : of.from} to={of.to} onChange={(from, to) => setOf({ ...of, from, to })} />
      </Sheet>

      <ConfirmSheet
        visible={sheet === 'rm'}
        onClose={close}
        title={cur?.invited ? `Cancel ${cur.name}’s invite?` : `Remove ${cur?.name ?? ''}?`}
        message={cur?.invited ? 'The link in their email stops working.' : 'They lose access straight away. Their future bookings stay in your calendar so you can reassign them.'}
        confirmLabel={cur?.invited ? 'Cancel invite' : 'Remove'}
        confirmDisabled={remove.isPending}
        onConfirm={() => cur && remove.mutate(cur)}
      />
    </Screen>
  );
}

/** Map a chip label back to its hour. */
function setHour(label: string, apply: (h: number) => void) {
  const h = SHIFT_HOURS.find((x) => fmtHour(x) === label);
  if (h !== undefined) apply(h);
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: spacing.xxs },
  tabs: { marginHorizontal: -gutter },
  body: { padding: gutter, paddingTop: spacing.x2, paddingBottom: spacing.x9, gap: spacing.md },
  member: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, borderRadius: radius.x4, backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline },
  week: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: radius.x4, backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline },
  weekText: { flex: 1 },
  heads: { flexDirection: 'row', gap: CELL_GAP, paddingHorizontal: spacing.sm },
  nameCol: { width: NAME_COL, justifyContent: 'center', gap: spacing.hair },
  dayCol: { flex: 1, minWidth: 0 },
  rosterRow: { flexDirection: 'row', gap: CELL_GAP, padding: spacing.sm, paddingRight: spacing.sm - 2, borderRadius: radius.x3, backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline },
  cell: { flex: 1, minWidth: 0, minHeight: CELL_H, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', gap: spacing.hair, paddingVertical: spacing.xs },
  cellOn: { backgroundColor: colors.surfaceIce },
  cellOff: { backgroundColor: colors.warningSoft },
  cellNone: { backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.borderBlue, borderStyle: 'dashed' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  swatch: { width: LEGEND, height: LEGEND, borderRadius: radius.sm, minHeight: 0 },
  offIcon: { width: size.touch, height: size.touch, borderRadius: size.touch / 2, backgroundColor: colors.warningSoft, alignItems: 'center', justifyContent: 'center' },
  none: { marginTop: spacing.x2 },
  field: { gap: spacing.sm },
  link: { alignSelf: 'flex-start', minHeight: size.chipMd, justifyContent: 'center' },
});
